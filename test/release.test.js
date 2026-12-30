'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const proof = require('../lib/reconcile');
const demo = require('../public/demo');

test('example exports reproduce the browser demo', () => {
  const read = name => fs.readFileSync(path.join(__dirname, '..', 'examples', name), 'utf8');
  assert.deepEqual(proof.reconcile(read('checkout.csv'), read('invoice.csv')), proof.reconcile(demo.ledger, demo.invoice));
});

test('portable release contains valid inline scripts and no external assets', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'dist', 'billproof.html'), 'utf8');
  const scripts = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g), match => match[1]);
  assert.equal(scripts.length, 3);
  scripts.forEach(source => new vm.Script(source));
  assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+href=/);
  assert.match(html, /Trace every billing difference/);
});

