import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { setupControl } from './helpers/testControl.js';
import { connectTestDB, clearTestDB, disconnectTestDB } from './helpers/db.js';

test.before(connectTestDB);
test.after(disconnectTestDB);
test.afterEach(clearTestDB);

const ISSUER = 'https://central.test';
const ORIGIN = 'https://admin.example.com';
const PRODUCT = 'deployment-maintainer';
const central = generateKeyPairSync('rsa', { modulusLength: 2048 });
const other = generateKeyPairSync('rsa', { modulusLength: 2048 });
const pem = central.publicKey.export({ type: 'spki', format: 'pem' });

const sign = (claims = {}, { key = central, ...options } = {}) =>
  jwt.sign(
    { permissions: [`${PRODUCT}:read`, `${PRODUCT}:write`], ...claims },
    key.privateKey,
    { algorithm: 'RS256', issuer: ISSUER, audience: PRODUCT, subject: 'acct-1', expiresIn: 120, ...options },
  );

const raw = (claims) =>
  jwt.sign(
    { permissions: [`${PRODUCT}:read`], sub: 'acct-1', iss: ISSUER, aud: PRODUCT, ...claims },
    central.privateKey,
    { algorithm: 'RS256' },
  );

const enabled = {
  SUPER_ADMIN_JWT_PUBLIC_KEY: pem.replace(/\n/g, '\\n'),
  SUPER_ADMIN_JWT_ISSUER: ISSUER,
  SUPER_ADMIN_WEB_ORIGIN: [ORIGIN],
};
const bearer = (t) => ({ Authorization: `Bearer ${t}` });

test('valid token: read and write routes, /me shape', async () => {
  const { app } = await setupControl({ login: false, config: enabled });
  const t = sign();
  const list = await request(app).get('/api/servers').set(bearer(t));
  assert.equal(list.status, 200);
  const me = await request(app).get('/api/auth/me').set(bearer(t));
  assert.deepEqual(me.body, { user: { id: 'acct-1', email: null, source: 'central' } });
  // Write passes auth (then fails validation, not 401/403).
  const create = await request(app).post('/api/servers').set(bearer(t)).send({});
  assert.equal(create.status, 400);
  // Proxy passes auth (invalid server id -> 404 from the handler).
  const proxied = await request(app).get('/api/servers/nope/api/apps').set(bearer(t));
  assert.equal(proxied.status, 404);
});

test('rejections are 401: wrong audience, issuer, signature, expired, too long, no sub, no token', async () => {
  const { app } = await setupControl({ login: false, config: enabled });
  const now = Math.floor(Date.now() / 1000);
  const cases = {
    audience: sign({}, { audience: 'pathfinder' }),
    issuer: sign({}, { issuer: 'https://evil.test' }),
    signature: sign({}, { key: other }),
    expired: raw({ iat: now - 400, exp: now - 100 }),
    old: raw({ iat: now - 400, exp: now + 100 }),
    tooLong: sign({}, { expiresIn: 301 }),
    noSub: raw({ sub: undefined, iat: now, exp: now + 60 }),
    hs256: jwt.sign({ sub: 'x' }, 'x'.repeat(32), { audience: PRODUCT, issuer: ISSUER, expiresIn: 60 }),
  };
  for (const [name, token] of Object.entries(cases)) {
    const res = await request(app).get('/api/servers').set(bearer(token));
    assert.equal(res.status, 401, name);
  }
  await request(app).get('/api/servers').expect(401);
});

test('permissions: read vs write, strict', async () => {
  const { app } = await setupControl({ login: false, config: enabled });
  const readOnly = sign({ permissions: [`${PRODUCT}:read`] });
  const writeOnly = sign({ permissions: [`${PRODUCT}:write`] });
  const otherProduct = sign({ permissions: ['pathfinder:read', 'pathfinder:write'] });
  assert.equal((await request(app).get('/api/servers').set(bearer(readOnly))).status, 200);
  assert.equal((await request(app).post('/api/servers').set(bearer(readOnly)).send({})).status, 403);
  assert.equal((await request(app).delete('/api/servers/64b7f0f0f0f0f0f0f0f0f0f0').set(bearer(readOnly))).status, 403);
  assert.equal((await request(app).post('/api/servers/64b7f0f0f0f0f0f0f0f0f0f0/api/apps').set(bearer(readOnly)).send({})).status, 403);
  assert.equal((await request(app).get('/api/servers').set(bearer(writeOnly))).status, 403);
  assert.equal((await request(app).get('/api/servers').set(bearer(otherProduct))).status, 403);
});

test('central identity cannot change the local password', async () => {
  const { app } = await setupControl({ login: false, config: enabled });
  const res = await request(app)
    .post('/api/settings/password')
    .set(bearer(sign()))
    .send({ currentPassword: 'a', newPassword: 'b'.repeat(12) });
  assert.equal(res.status, 403);
  assert.match(res.body.error, /Admin Controller/);
});

test('cookie login keeps working with central auth on, and a cookie is not a bearer', async () => {
  const { app, agent } = await setupControl({ config: enabled });
  await agent.get('/api/servers').expect(200);
  const me = await agent.get('/api/auth/me').expect(200);
  assert.equal(me.body.user.email, 'admin@example.com');
  // A non-RS256 bearer is ignored, so the cookie still decides.
  await agent.get('/api/servers').set('Authorization', 'Bearer not-a-jwt').expect(200);
  // RS256 bearer that fails verification is never rescued by the cookie.
  await agent.get('/api/servers').set(bearer(sign({}, { key: other }))).expect(401);
  await request(app).get('/api/servers').expect(401);
});

test('feature off when env is unset (or only half set)', async () => {
  for (const config of [{}, { SUPER_ADMIN_JWT_PUBLIC_KEY: enabled.SUPER_ADMIN_JWT_PUBLIC_KEY }, { SUPER_ADMIN_JWT_ISSUER: ISSUER }]) {
    await clearTestDB();
    const { app } = await setupControl({ login: false, config });
    const res = await request(app).get('/api/servers').set(bearer(sign()));
    assert.equal(res.status, 401);
  }
});

test('CORS: admin origin gets Authorization without credentials; others get nothing', async () => {
  const { app } = await setupControl({ login: false, config: enabled });
  const pre = await request(app)
    .options('/api/servers/64b7f0f0f0f0f0f0f0f0f0f0/api/apps')
    .set('Origin', ORIGIN)
    .set('Access-Control-Request-Method', 'POST')
    .set('Access-Control-Request-Headers', 'authorization,content-type');
  assert.equal(pre.status, 204);
  assert.equal(pre.headers['access-control-allow-origin'], ORIGIN);
  assert.equal(pre.headers['access-control-allow-credentials'], undefined);
  assert.match(pre.headers['access-control-allow-headers'], /Authorization/i);
  const evil = await request(app).options('/api/servers').set('Origin', 'https://evil.test').set('Access-Control-Request-Method', 'GET');
  assert.equal(evil.headers['access-control-allow-origin'], undefined);
  // Writes from the admin origin need a bearer; cookie-only writes are rejected by the origin check.
  const noBearer = await request(app).post('/api/auth/login').set('Origin', ORIGIN).send({});
  assert.equal(noBearer.status, 403);
  const withBearer = await request(app).post('/api/servers').set('Origin', ORIGIN).set(bearer(sign())).send({});
  assert.equal(withBearer.status, 400);
});

test('no CORS for the admin origin when SUPER_ADMIN_WEB_ORIGIN is unset', async () => {
  const { app } = await setupControl({ login: false });
  const res = await request(app).get('/api/health').set('Origin', ORIGIN);
  assert.equal(res.headers['access-control-allow-origin'], undefined);
});
