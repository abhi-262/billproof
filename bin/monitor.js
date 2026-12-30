'use strict';

const fs = require('node:fs');
const crypto = require('node:crypto');
const { reconcile } = require('../lib/reconcile');

function readExport(file) {
  if (fs.statSync(file).size > 2000000) throw new Error('Each CSV must be at most 2 MB.');
  return fs.readFileSync(file, 'utf8');
}

function start(ledgerPath, invoicePath, once) {
  let previous;
  function check() {
    try {
      const ledger = readExport(ledgerPath);
      const invoice = readExport(invoicePath);
      const fingerprint = crypto.createHash('sha256').update(JSON.stringify([ledger, invoice])).digest('hex');
      if (fingerprint === previous) return;
      const report = reconcile(ledger, invoice);
      previous = fingerprint;
      const result = {
        checkedAt: new Date().toISOString(),
        summary: report.summary,
        flaggedOrders: report.orders.filter(order => !order.matched).map(order => order.orderId)
      };
      console.log(JSON.stringify(result));
      if (once) process.exitCode = report.summary.flagged ? 2 : 0;
    } catch (error) {
      previous = undefined;
      console.error(JSON.stringify({ checkedAt: new Date().toISOString(), error: error.message }));
      if (once) process.exitCode = 1;
    }
  }
  check();
  if (!once) return setInterval(check, 5000);
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.length < 2 || args.includes('--help') || args.slice(2).some(arg => arg !== '--once')) {
    console.error('Usage: node bin/monitor.js CHECKOUT.csv INVOICE.csv [--once]');
    process.exitCode = args.includes('--help') ? 0 : 1;
  } else start(args[0], args[1], args.includes('--once'));
}

module.exports = { start };

