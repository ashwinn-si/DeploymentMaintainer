import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import request from 'supertest';
import { setupControl } from './helpers/testControl.js';
import { connectTestDB, clearTestDB, disconnectTestDB } from './helpers/db.js';

test.before(connectTestDB);
test.after(disconnectTestDB);
test.afterEach(clearTestDB);

const built = fs.existsSync(new URL('../../web/dist/site-preview.html', import.meta.url));

test('only the preview frame gets the loose policy, and it is always sandboxed', { skip: !built && 'needs npm run build' }, async () => {
  const { app } = await setupControl({ login: false });
  const frame = (await request(app).get('/site-preview.html').expect(200)).headers['content-security-policy'];
  assert.match(frame, /^sandbox /);
  assert.doesNotMatch(frame, /allow-same-origin/);
  assert.match(frame, /frame-ancestors 'self'/);
  const dashboard = (await request(app).get('/').expect(200)).headers['content-security-policy'];
  assert.match(dashboard, /script-src 'self'/);
  assert.doesNotMatch(dashboard, /unsafe-eval/);
});
