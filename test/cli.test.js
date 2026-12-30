'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.join(__dirname, '..');
const files = ['examples/checkout.csv', 'examples/invoice.csv'];

function run(script, args) {
  return spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8' });
}

test('CLI flags differences and supports an explicit demo override', () => {
  const flagged = run('bin/billproof.js', files);
  assert.equal(flagged.status, 2);
  assert.equal(JSON.parse(flagged.stdout).summary.flagged, 3);
  const allowed = run('bin/billproof.js', [...files, '--format', 'csv', '--allow-differences']);
  assert.equal(allowed.status, 0);
  assert.match(allowed.stdout, /BP-1004/);
  assert.equal(run('bin/billproof.js', ['missing.csv', files[1]]).status, 1);
});

test('monitor checks once and returns a machine-readable result', () => {
  const result = run('bin/monitor.js', [...files, '--once']);
  assert.equal(result.status, 2);
  const output = JSON.parse(result.stdout);
  assert.deepEqual(output.flaggedOrders, ['BP-1001', 'BP-1002', 'BP-1004']);
  assert.equal(run('bin/monitor.js', ['missing.csv', files[1], '--once']).status, 1);
});

