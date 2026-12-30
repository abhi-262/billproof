'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { handler } = require('../server');

function request(method, url) {
  return new Promise(resolve => {
    const response = {
      headers: {},
      setHeader(key, value) { this.headers[key] = value; },
      writeHead(status, headers) { this.status = status; Object.assign(this.headers, headers); },
      end(body) { resolve({ status: this.status, headers: this.headers, body }); }
    };
    handler({ method, url }, response);
  });
}

test('serves the workspace and shared engine with security headers', async () => {
  const page = await request('GET', '/');
  assert.equal(page.status, 200);
  assert.match(page.body.toString(), /Trace every billing difference/);
  assert.match(page.headers['Content-Security-Policy'], /default-src 'self'/);
  const engine = await request('GET', '/reconcile.js');
  assert.equal(engine.status, 200);
  assert.match(engine.body.toString(), /function reconcile/);
});

test('rejects writes and paths outside the asset allowlist', async () => {
  assert.equal((await request('POST', '/')).status, 405);
  assert.equal((await request('GET', '/package.json')).status, 404);
  assert.equal((await request('GET', '/../../config.js')).status, 404);
});

