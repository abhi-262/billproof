#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const { reconcile, summaryCsv } = require('../lib/reconcile');

function main(args) {
  if (args.includes('--help') || args.length < 2) {
    console.error('Usage: node bin/billproof.js CHECKOUT.csv INVOICE.csv [--format json|csv] [--allow-differences]');
    return args.includes('--help') ? 0 : 1;
  }
  const [ledgerPath, invoicePath, ...options] = args;
  let format = 'json';
  let allowDifferences = false;
  for (let i = 0; i < options.length; i++) {
    if (options[i] === '--allow-differences') allowDifferences = true;
    else if (options[i] === '--format' && ['json', 'csv'].includes(options[i + 1])) format = options[++i];
    else throw new Error('Unknown option: ' + options[i]);
  }
  function readFile(file) {
    if (fs.statSync(file).size > 2000000) throw new Error('Each CSV must be at most 2 MB.');
    return fs.readFileSync(file, 'utf8');
  }
  const report = reconcile(readFile(ledgerPath), readFile(invoicePath));
  process.stdout.write(format === 'csv' ? summaryCsv(report) : JSON.stringify(report, null, 2) + '\n');
  return report.summary.flagged && !allowDifferences ? 2 : 0;
}

if (require.main === module) {
  try { process.exitCode = main(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}

module.exports = { main };

