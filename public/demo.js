(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BillProofDemo = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // Synthetic exports. Values represent a checkout and a legacy invoice.
  const header = 'order_id,line_id,description,hsn,gst_percent,gross,discount,tax,total';
  const ledger = [
    ['BP-1001', '1', 'Rice', '1006', 5, 640, 0, 32, 672],
    ['BP-1001', '2', 'Ghee', '0405', 12, 450, 0, 54, 504],
    ['BP-1002', '1', 'Tea', '0902', 18, 800, 80, 129.60, 849.60],
    ['BP-1002', '2', 'Rice', '1006', 5, 400, 40, 18, 378],
    ['BP-1004', '1', 'Tea', '0902', 18, 2240, 150, 376.20, 2466.20],
    ['BP-1008', '1', 'Tea', '0902', 18, 1000, 0, 180, 1180],
    ['BP-1008', '2', 'Coffee', '0901', 18, 1000, 0, 180, 1180]
  ];
  const invoice = [
    ['BP-1001', '1', 'Rice', '1006', 18, 640, 0, 115.20, 755.20],
    ['BP-1001', '2', 'Ghee', '0405', 18, 450, 0, 81, 531],
    ['BP-1002', '1', 'Tea', '0902', 18, 800, 94.40, 144, 849.60],
    ['BP-1002', '2', 'Rice', '1006', 18, 400, 47.20, 72, 424.80],
    ['BP-1004', '1', 'Tea', '0902', 18, 2240, 264.32, 403.20, 2378.88],
    ['BP-1008', '1', 'Tea', '0902', 18, 1000, 0, 180, 1180],
    ['BP-1008', '2', 'Coffee', '0901', 18, 1000, 0, 180, 1180]
  ];
  const csv = rows => header + '\n' + rows.map(row => row.join(',')).join('\n') + '\n';
  return { ledger: csv(ledger), invoice: csv(invoice) };
});

