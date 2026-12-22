import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { setupTestServer } from './helpers/testServer.js';
import { disconnectTestDB, clearTestDB } from './helpers/db.js';
import { normalizeSiteFiles, siteSha, MAX_SITE_BYTES, MAX_SITE_FILES } from '../src/lib/pastedSite.js';
import { defaultSteps, normalizeSteps } from '../src/steps/index.js';
import { getPublishedAppCurrentDir } from '../src/steps/publish.js';
import App from '../src/models/App.js';
import SiteVersion from '../src/models/SiteVersion.js';

test.after(disconnectTestDB);

const PAGE = '<!doctype html><html><head><title>x</title></head><body><h1>hi</h1></body></html>';
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 255, 254, 10]);
const text = (filePath, content) => ({ path: filePath, content, encoding: 'utf8' });
// { 'index.html': '...' } -> the file list the API takes
const site = (files) => Object.entries(files).map(([p, content]) => text(p, content));

// --- validation -------------------------------------------------------------------

test('normalizeSiteFiles sorts, so the same site always hashes the same', () => {
  const a = normalizeSiteFiles(site({ 'index.html': 'x', 'a/b c.css': '' }));
  const b = normalizeSiteFiles(site({ 'a/b c.css': '', 'index.html': 'x' }));
  assert.equal(siteSha(a), siteSha(b));
  assert.match(siteSha(a), /^[0-9a-f]{40}$/);
  assert.notEqual(siteSha(a), siteSha(normalizeSiteFiles(site({ 'index.html': 'y', 'a/b c.css': '' }))));
});

test('normalizeSiteFiles refuses names that could leave the folder or never be published', () => {
  const bad = ['../x.js', '/etc/x', 'a/../../x', 'a//b', '.env', 'a/.git/config', 'a\\b', 'node_modules/x.js', 'x\0.js', 'a/', '', ' a.js', `${'a'.repeat(201)}`];
  for (const name of bad) {
    assert.throws(() => normalizeSiteFiles([text('index.html', 'x'), text(name, '')]), (err) => err.status === 400, JSON.stringify(name));
  }
  for (const name of ['my photo (1).png', 'über/日本.html', 'a.min.js']) {
    assert.ok(normalizeSiteFiles([text('index.html', 'x'), text(name, '')]), name);
  }
});

test('normalizeSiteFiles refuses duplicates, file/folder clashes, a missing page and oversized sites', () => {
  assert.throws(() => normalizeSiteFiles([text('index.html', 'a'), text('index.html', 'b')]), /there twice/);
  assert.throws(() => normalizeSiteFiles(site({ 'index.html': 'a', a: '', 'a/b.js': '' })), /both a file and a folder/);
  assert.throws(() => normalizeSiteFiles(site({ 'home.html': 'a' })), /needs an index\.html/);
  assert.throws(() => normalizeSiteFiles(site({ 'index.html': ' \n' })), /needs an index\.html/);
  assert.throws(() => normalizeSiteFiles(site({ 'index.html': 'a'.repeat(MAX_SITE_BYTES + 1) })), (err) => err.status === 413);
  const many = Array.from({ length: MAX_SITE_FILES }, (_, i) => text(`${i}.txt`, ''));
  assert.throws(() => normalizeSiteFiles([text('index.html', 'a'), ...many]), /Too many files/);
});

test('the two sources cannot use each other\'s steps', () => {
  const paste = defaultSteps('site', 'static', 'paste');
  assert.deepEqual(paste.map((s) => s.type), ['pasteFiles', 'publish', 'nginx', 'healthCheck']);
  assert.ok(normalizeSteps(paste, { kind: 'static', source: 'paste' }));
  assert.throws(() => normalizeSteps(paste, { kind: 'static' }), /gitSync must be the first step/);
  assert.throws(() => normalizeSteps(defaultSteps('site', 'static'), { kind: 'static', source: 'paste' }), /pasteFiles must be the first/);
  assert.throws(
    () => normalizeSteps([...paste, { type: 'custom', enabled: true, config: { command: 'ls' } }], { kind: 'static', source: 'paste' }),
    /cannot use the custom step/,
  );
});

// --- end to end -------------------------------------------------------------------

async function finished(agent, id) {
  const deadline = Date.now() + 25000;
  for (;;) {
    const { deployment } = (await agent.get(`/api/deployments/${id}`)).body;
    if (['success', 'failed', 'cancelled'].includes(deployment.status)) return deployment;
    if (Date.now() > deadline) throw new Error('deployment did not finish in time');
    await new Promise((r) => setTimeout(r, 100));
  }
}

async function withServer(fn) {
  const server = await setupTestServer();
  try {
    await fn(server);
  } finally {
    await server.cleanup();
    await clearTestDB();
  }
}

const create = (agent, name, files, extra = {}) => agent.post('/api/apps').send({ source: 'paste', name, files: Array.isArray(files) ? files : site(files), ...extra });
const save = (agent, id, files, extra = {}) => agent.patch(`/api/apps/${id}/files`).send({ files: site(files), ...extra });
const savedFiles = async (agent, id) => (await agent.get(`/api/apps/${id}/files`)).body.version.files;

test('paste, deploy, edit, roll back and delete a site without any repository', () => withServer(async ({ agent, config, publishedDir }) => {
  const created = await create(agent, 'demo', [text('index.html', PAGE), text('css/style.css', 'h1{}'), { path: 'img/a b.png', content: PNG.toString('base64'), encoding: 'base64' }], { deploy: true });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  const { app } = created.body;
  assert.deepEqual([app.source, app.kind, app.repoFullName, app.port, app.path], ['paste', 'static', null, null, '/demo']);
  const first = await finished(agent, created.body.deployment.id);
  assert.equal(first.status, 'success', first.error);

  const live = (file) => path.join(getPublishedAppCurrentDir(config, 'demo'), file);
  assert.equal(fs.readFileSync(live('index.html'), 'utf8'), PAGE);
  assert.equal(fs.readFileSync(live('css/style.css'), 'utf8'), 'h1{}');
  assert.deepEqual(fs.readFileSync(live('img/a b.png')), PNG, 'binary files survive byte for byte');
  assert.ok(fs.existsSync(path.join(config.APPS_DIR, 'demo', 'index.html')), 'the site has its own folder');

  // Saving alone changes nothing that is live.
  const v2 = PAGE.replace('hi', 'second');
  const saved = await save(agent, app.id, { 'index.html': v2 });
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  assert.equal(saved.body.deployment, null);
  assert.notEqual(saved.body.version.sha, first.commitSha);
  assert.match(fs.readFileSync(live('index.html'), 'utf8'), /hi/);
  assert.deepEqual(await savedFiles(agent, app.id), site({ 'index.html': v2 }));

  const deploy = await agent.post(`/api/apps/${app.id}/deploy`).send({ mode: 'update', branch: 'ignored' });
  const second = await finished(agent, deploy.body.deployment.id);
  assert.equal(second.status, 'success', second.error);
  assert.equal(second.commitSha, saved.body.version.sha);
  assert.equal(second.branch, 'pasted');
  assert.equal(fs.readFileSync(live('index.html'), 'utf8'), v2);
  assert.equal(fs.existsSync(live('css')), false, 'a removed file must not stay published');

  const rollback = await agent.post(`/api/deployments/${first.id}/rollback`);
  assert.equal(rollback.status, 200, JSON.stringify(rollback.body));
  const third = await finished(agent, rollback.body.deployment.id);
  assert.equal(third.status, 'success', third.error);
  assert.deepEqual(fs.readFileSync(live('img/a b.png')), PNG);

  // Everything that assumes a repository answers calmly.
  assert.equal((await agent.get(`/api/apps/${app.id}/updates`)).body.behindBy, 0);
  assert.equal((await agent.get(`/api/apps/${app.id}/commits`)).status, 200);
  assert.equal((await agent.get('/api/apps')).status, 200);
  assert.equal((await agent.get('/api/ports')).body.rows[0].repoFullName, null);
  assert.equal((await agent.patch(`/api/apps/${app.id}`).send({ branch: 'main' })).status, 400);

  assert.equal((await agent.delete(`/api/apps/${app.id}`).send({ confirmName: 'demo' })).status, 200);
  assert.equal(await SiteVersion.countDocuments({}), 0);
  assert.equal(fs.existsSync(path.join(config.APPS_DIR, 'demo')), false);
  assert.equal(fs.existsSync(path.join(publishedDir, 'demo')), false);
}));

test('an in-place deploy (staged deploys off) also replaces the old files', () => withServer(async ({ agent, config }) => {
  const { app } = (await create(agent, 'inplace', { 'index.html': PAGE, 'script.js': 'a()' })).body;
  await agent.patch(`/api/apps/${app.id}`).send({ stagedDeploys: false });
  const one = await agent.post(`/api/apps/${app.id}/deploy`).send({ mode: 'update' });
  assert.equal((await finished(agent, one.body.deployment.id)).status, 'success');
  const two = await save(agent, app.id, { 'index.html': PAGE }, { deploy: true });
  assert.equal((await finished(agent, two.body.deployment.id)).status, 'success');
  assert.deepEqual(fs.readdirSync(path.join(config.APPS_DIR, 'inplace')), ['index.html']);
}));

test('drafts that were never deployed are pruned; re-saving older content makes it the newest again', () => withServer(async ({ agent }) => {
  const { app } = (await create(agent, 'drafts', { 'index.html': 'one' })).body;
  for (const html of ['two', 'three']) await save(agent, app.id, { 'index.html': html });
  assert.equal(await SiteVersion.countDocuments({ appId: app.id }), 1);

  const dep = await agent.post(`/api/apps/${app.id}/deploy`).send({ mode: 'update' });
  assert.equal((await finished(agent, dep.body.deployment.id)).status, 'success');
  await save(agent, app.id, { 'index.html': 'four' });
  assert.equal(await SiteVersion.countDocuments({ appId: app.id }), 2, 'the deployed version is kept for rollback');
  await save(agent, app.id, { 'index.html': 'three' });
  assert.equal((await savedFiles(agent, app.id))[0].content, 'three');
}));

test('bad input is refused and GitHub apps keep their own rules', () => withServer(async ({ agent, fixture }) => {
  assert.equal((await create(agent, 'empty', { 'index.html': '' })).status, 400);
  assert.equal((await agent.post('/api/apps').send({ source: 'paste', name: 'nofiles' })).status, 400);
  assert.equal(await App.countDocuments({}), 0);

  const noRepo = await agent.post('/api/apps').send({ name: 'x', branch: 'main', nodeVersion: '20' });
  assert.equal(noRepo.status, 400);
  assert.ok(noRepo.body.issues.some((i) => i.path[0] === 'repoFullName'));

  const git = await agent.post('/api/apps').send({
    name: 'git-site', kind: 'static', repoFullName: fixture.repoFullName, branch: 'main', nodeVersion: '20',
  });
  assert.equal(git.body.app.source, 'github');
  assert.equal((await agent.get(`/api/apps/${git.body.app.id}/files`)).status, 409);
  assert.equal((await agent.patch(`/api/apps/${git.body.app.id}/files`).send({ files: site({ 'index.html': 'x' }) })).status, 409);
  assert.equal((await agent.post(`/api/apps/${git.body.app.id}/duplicate`).send({ name: 'y', copyEnv: false })).status, 400);
}));

test('duplicate and backup/restore carry the pasted files', () => withServer(async ({ agent }) => {
  const { app } = (await create(agent, 'orig', { 'index.html': PAGE, 'script.js': 'a()' })).body;
  const dup = await agent.post(`/api/apps/${app.id}/duplicate`).send({ name: 'copy', copyEnv: true });
  assert.equal(dup.status, 201, JSON.stringify(dup.body));
  assert.equal(dup.body.app.path, '/copy');
  assert.equal((await savedFiles(agent, dup.body.app.id))[1].content, 'a()');

  const passphrase = 'pw12345678';
  const file = (await agent.post('/api/config/export').send({ appIds: [app.id], passphrase })).body;
  assert.equal(file.version, 3);
  await agent.delete(`/api/apps/${app.id}`).send({ confirmName: 'orig' });

  const preview = await agent.post('/api/config/import/preview').send({ file, passphrase });
  assert.equal(preview.body.rows[0].source, 'paste');
  // Larger than the 2 MB limit of every other route.
  const big = { ...file, apps: [{ ...file.apps[0], files: site({ 'index.html': PAGE, 'data.js': `//${'x'.repeat(3_000_000)}` }) }] };
  const imported = await agent.post('/api/config/import').send({ file: big, passphrase, rows: [{ name: 'orig', action: 'create' }], deploy: true });
  assert.equal(imported.status, 200, JSON.stringify(imported.body));
  assert.equal((await finished(agent, imported.body.deployments[0].id)).status, 'success');
}));

test('uploads over 2 MB are accepted, but only with the server secret', () => withServer(async ({ agent, app }) => {
  const files = { 'index.html': PAGE, 'big.txt': 'x'.repeat(3_000_000) };
  assert.equal((await create(agent, 'big', files)).status, 201);
  const { default: request } = await import('supertest');
  assert.equal((await request(app).post('/api/apps').send({ source: 'paste', name: 'x', files: site(files) })).status, 401);
}));

test('only the ten most recent deployed versions are kept, plus the live one', () => withServer(async ({ agent }) => {
  const { default: Deployment } = await import('../src/models/Deployment.js');
  const created = (await create(agent, 'many', { 'index.html': 'v0' })).body.app;
  const deployedNow = async (sha, number) => Deployment.create({ appId: created.id, number, branch: 'pasted', commitSha: sha, nodeVersion: '20', mode: 'update', status: 'success' });
  const v0 = (await agent.get(`/api/apps/${created.id}/files`)).body.version.sha;
  await deployedNow(v0, 1);
  await App.updateOne({ _id: created.id }, { currentCommitSha: v0 });
  for (let i = 1; i <= 13; i += 1) {
    const { version } = (await save(agent, created.id, { 'index.html': `v${i}` })).body;
    await deployedNow(version.sha, i + 1);
  }
  const kept = await SiteVersion.find({ appId: created.id }).lean();
  assert.ok(kept.some((v) => v.sha === v0), 'the live version is never pruned');
  assert.equal(kept.length, 12, 'newest + 10 rollback targets + live');
}));
