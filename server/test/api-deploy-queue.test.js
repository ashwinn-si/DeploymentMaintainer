import test from 'node:test';
import assert from 'node:assert/strict';
import { setupTestServer } from './helpers/testServer.js';
import { disconnectTestDB } from './helpers/db.js';
import { __resetDeployerState } from '../src/services/deployer.js';

let server;

test.before(async () => {
  server = await setupTestServer();
});

test.after(async () => {
  __resetDeployerState();
  await server.cleanup();
  await disconnectTestDB();
});

const SLEEP_STEPS = [
  { type: 'gitSync', enabled: true, config: {} },
  { type: 'nodeSetup', enabled: true, config: {} },
  { type: 'writeEnv', enabled: true, config: { filename: '.env' } },
  { type: 'custom', enabled: true, config: { label: 'Wait', command: 'node -e "setTimeout(()=>{},2500)"' } },
];

async function makeApp(name, offset) {
  const { agent, fixture, config } = server;
  const res = await agent.post('/api/apps').send({
    name,
    repoFullName: fixture.repoFullName,
    branch: 'main',
    nodeVersion: '20',
    env: [],
    steps: SLEEP_STEPS,
    port: config.APP_PORT_START + 40 + offset,
  });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body.app;
}

async function status(id) {
  return (await server.agent.get(`/api/deployments/${id}`)).body.deployment.status;
}

async function waitFor(id, wanted, timeoutMs = 25000) {
  const end = Date.now() + timeoutMs;
  for (;;) {
    const s = await status(id);
    if (wanted.includes(s)) return s;
    if (Date.now() > end) throw new Error(`deployment ${id} is ${s}, wanted ${wanted}`);
    await new Promise((r) => setTimeout(r, 100));
  }
}

test('settings default to sequential and can be switched', async () => {
  const { agent } = server;
  const get = await agent.get('/api/settings/deploy');
  assert.equal(get.status, 200);
  assert.equal(get.body.deployQueueMode, 'sequential');
  const bad = await agent.patch('/api/settings/deploy').send({ deployQueueMode: 'chaos' });
  assert.equal(bad.status, 400);
  const set = await agent.patch('/api/settings/deploy').send({ deployQueueMode: 'parallel' });
  assert.equal(set.body.deployQueueMode, 'parallel');
  await agent.patch('/api/settings/deploy').send({ deployQueueMode: 'sequential' });
});

test('sequential mode queues the second deploy until the first finishes', async () => {
  const { agent } = server;
  const a = await makeApp('queue-a', 1);
  const b = await makeApp('queue-b', 2);

  const first = (await agent.post(`/api/apps/${a.id}/deploy`).send({ mode: 'update' })).body.deployment;
  const second = (await agent.post(`/api/apps/${b.id}/deploy`).send({ mode: 'update' })).body.deployment;
  assert.equal(first.status, 'running');
  assert.equal(second.status, 'queued');

  const list = (await agent.get('/api/apps')).body.apps;
  const rowB = list.find((x) => x.id === b.id);
  assert.equal(rowB.queuePosition, 1);
  assert.equal(rowB.activeDeploymentId, second.id);
  assert.notEqual(rowB.status, 'deploying', 'a queued app keeps its status until it starts');
  assert.equal(list.find((x) => x.id === a.id).queuePosition, null);

  assert.equal(await status(second.id), 'queued');
  await waitFor(first.id, ['success', 'failed']);
  await waitFor(second.id, ['running', 'success', 'failed']);
  const done = await waitFor(second.id, ['success', 'failed']);
  assert.ok(['success', 'failed'].includes(done));
  assert.equal((await agent.get('/api/apps')).body.apps.find((x) => x.id === b.id).queuePosition, null);
});

test('a queued deploy can be cancelled and never runs', async () => {
  const { agent } = server;
  const c = await makeApp('queue-c', 3);
  const d = await makeApp('queue-d', 4);
  const first = (await agent.post(`/api/apps/${c.id}/deploy`).send({ mode: 'update' })).body.deployment;
  const second = (await agent.post(`/api/apps/${d.id}/deploy`).send({ mode: 'update' })).body.deployment;
  assert.equal(second.status, 'queued');

  const cancel = await agent.post(`/api/deployments/${second.id}/cancel`);
  assert.equal(cancel.status, 200);
  assert.equal(cancel.body.deployment.status, 'cancelled');
  assert.equal((await agent.get(`/api/apps/${d.id}`)).body.app.activeDeploymentId, null);

  await waitFor(first.id, ['success', 'failed']);
  assert.equal(await status(second.id), 'cancelled');
  // the slot is free again for a new deploy of the cancelled app
  const again = await agent.post(`/api/apps/${d.id}/deploy`).send({ mode: 'update' });
  assert.equal(again.status, 200);
  await waitFor(again.body.deployment.id, ['success', 'failed']);
});

test('parallel mode starts both deploys at once', async () => {
  const { agent } = server;
  await agent.patch('/api/settings/deploy').send({ deployQueueMode: 'parallel' });
  try {
    const e = await makeApp('queue-e', 5);
    const f = await makeApp('queue-f', 6);
    const one = (await agent.post(`/api/apps/${e.id}/deploy`).send({ mode: 'update' })).body.deployment;
    const two = (await agent.post(`/api/apps/${f.id}/deploy`).send({ mode: 'update' })).body.deployment;
    assert.equal(one.status, 'running');
    assert.equal(two.status, 'running');
    await waitFor(one.id, ['success', 'failed']);
    await waitFor(two.id, ['success', 'failed']);
  } finally {
    await agent.patch('/api/settings/deploy').send({ deployQueueMode: 'sequential' });
  }
});
