'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const proof = require('../lib/reconcile');
const demo = require('../public/demo');

const header = 'order_id,line_id,description,hsn,gst_percent,gross,discount,tax,total\n';
const csv = row => header + row + '\n';

test('demo identifies slab and capped discount differences and a clean order', () => {
  const report = proof.reconcile(demo.ledger, demo.invoice);
  assert.deepEqual(report.summary, { orders: 4, matched: 1, flagged: 3 });
  const byId = Object.fromEntries(report.orders.map(order => [order.orderId, order]));
  assert.equal(byId['BP-1001'].delta.tax, 11020);
  assert.equal(byId['BP-1004'].ledger.discount, 15000);
  assert.equal(byId['BP-1004'].invoice.discount, 26432);
  assert.equal(byId['BP-1008'].matched, true);
  assert.ok(byId['BP-1001'].lines[0].issues.some(issue => issue.code === 'RATE_DIFF'));
});

test('parses BOM, quoted commas, escaped quotes and multiline descriptions', () => {
  const input = '\uFEFF' + header.replace(/\n/g, '\r\n') + 'A,1,"Tea, ""green""\nloose",0902,18,100,0,18,118\r\n';
  const [line] = proof.parseExport(input);
  assert.equal(line.description, 'Tea, "green"\nloose');
  assert.equal(line.hsn, '0902');
  assert.equal(line.tax, 1800);
});

test('preserves paise and checks the stated rate after discount', () => {
  const input = csv('A,1,Tea,0902,18,100.05,10.01,16.21,106.25');
  const report = proof.reconcile(input, input);
  assert.equal(report.orders[0].matched, true);
  assert.equal(report.orders[0].ledger.total, 10625);
});

test('reports arithmetic problems even when both exports contain the same error', () => {
  const input = csv('A,1,Tea,0902,18,100,10,18,118');
  const order = proof.reconcile(input, input).orders[0];
  assert.equal(order.matched, false);
  assert.deepEqual(order.lines[0].issues.map(issue => issue.code), ['TAX_MATH', 'TOTAL_MATH', 'TAX_MATH', 'TOTAL_MATH']);
});

test('flags missing lines and entire orders without inventing totals', () => {
  const report = proof.reconcile(csv('A,1,Tea,0902,18,100,0,18,118'), csv('B,1,Tea,0902,18,100,0,18,118'));
  assert.equal(report.summary.flagged, 2);
  assert.equal(report.orders[0].invoice, null);
  assert.equal(report.orders[0].delta, null);
  assert.equal(report.orders[0].lines[0].issues[0].code, 'MISSING_INVOICE');
});

test('rejects duplicate IDs, malformed amounts, impossible discounts and broken CSV', () => {
  const row = 'A,1,Tea,0902,18,100,0,18,118';
  assert.throws(() => proof.parseExport(header + row + '\n' + row), /duplicate order and line/i);
  assert.throws(() => proof.parseExport(csv('A,1,Tea,0902,18,1e3,0,18,118')), /gross must/);
  assert.throws(() => proof.parseExport(csv('A,1,Tea,0902,18,10,11,0,0')), /discount exceeds/);
  assert.throws(() => proof.parseExport(csv('A,1,"Tea,0902,18,100,0,18,118')), /Unclosed/);
  assert.throws(() => proof.parseExport(csv('A,1,Tea,0902,101,100,0,18,118')), /too large/);
  assert.throws(() => proof.parseExport('order_id,line_id\nA,1'), /Missing column/);
});

test('summary escapes spreadsheet formulas and reports invoice minus checkout', () => {
  const ledger = csv('=SUM(A1),1,Tea,0902,18,100,0,18,118');
  const invoice = csv('=SUM(A1),1,Tea,0902,18,100,0,19,119');
  const output = proof.summaryCsv(proof.reconcile(ledger, invoice));
  assert.ok(output.includes('"\'=SUM(A1)"'));
  assert.ok(output.includes('"118.00","119.00","1.00"'));
});

test('summary keeps a negative monetary difference numeric', () => {
  const ledger = csv('A,1,Tea,0902,18,100,0,18,118');
  const invoice = csv('A,1,Tea,0902,18,100,0,17,117');
  assert.ok(proof.summaryCsv(proof.reconcile(ledger, invoice)).includes('"118.00","117.00","-1.00"'));
});

