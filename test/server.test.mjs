import test from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { createApp } from '../server.mjs';

const server = createApp({ apiKey: '', models: ['x'], restUntil: new Map(), fetch: () => { throw new Error('no network in tests'); } });
let base;
test.before(() => new Promise((done) => server.listen(0, '127.0.0.1', () => { base = `http://127.0.0.1:${server.address().port}`; done(); })));
test.after(() => server.close());

test('serves the app', async () => {
  const response = await fetch(base);
  assert.equal(response.status, 200);
  assert.match(await response.text(), /DEXVERSE/);
});

test('never serves .env or server code', async () => {
  const raw = (path) => new Promise((done, fail) => request(`${base}/`, { path }, (res) => { res.resume(); done(res.statusCode); }).on('error', fail).end());
  for (const path of ['/.env', '/../.env', '/..%2f.env', '/..%5c.env', '/../server.mjs', '/%2e%2e/lib/gemini.mjs']) assert.equal(await raw(path), 404, path);
});

test('health says if a key exists; scan without key gives a clear error', async () => {
  assert.deepEqual(await (await fetch(`${base}/api/health`)).json(), { keyConfigured: false });
  const response = await fetch(`${base}/api/scan`, { method: 'POST', body: JSON.stringify({ image: 'data:image/png;base64,AAAA' }) });
  assert.equal(response.status, 503);
  assert.equal((await response.json()).code, 'NO_KEY');
});

test('refuses very large photos', async () => {
  const response = await fetch(`${base}/api/scan`, { method: 'POST', body: 'x'.repeat(4_100_000) });
  assert.equal(response.status, 413);
});
