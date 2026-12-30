(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BillProof = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const fields = ['order_id', 'line_id', 'description', 'hsn', 'gst_percent', 'gross', 'discount', 'tax', 'total'];
  const moneyFields = ['gross', 'discount', 'tax', 'total'];

  function parseCsv(text) {
    if (typeof text !== 'string' || text.length > 2000000) throw new Error('CSV must be text under 2 MB.');
    text = text.replace(/^\uFEFF/, '');
    const rows = [];
    let row = [], cell = '', quoted = false, closed = false;
    function finishCell() {
      row.push(cell);
      cell = '';
      closed = false;
    }
    function finishRow() {
      finishCell();
      if (row.some(value => value.trim() !== '')) rows.push(row);
      row = [];
      if (rows.length > 20001) throw new Error('CSV exceeds 20,000 data rows.');
    }
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (quoted) {
        if (ch === '"') {
          if (text[i + 1] === '"') { cell += '"'; i++; }
          else { quoted = false; closed = true; }
        } else cell += ch;
      } else if (ch === ',') finishCell();
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        finishRow();
      } else if (ch === '"') {
        if (cell || closed) throw new Error('Unexpected quote in CSV.');
        quoted = true;
      } else {
        if (closed) throw new Error('Unexpected text after a quoted field.');
        cell += ch;
      }
    }
    if (quoted) throw new Error('Unclosed quoted field in CSV.');
    if (cell || row.length || closed) finishRow();
    return rows;
  }

  function decimal(value, field, rowNumber, maximum) {
    const text = value.trim();
    if (!/^\d+(\.\d{1,2})?$/.test(text)) {
      throw new Error('Row ' + rowNumber + ': ' + field + ' must be a nonnegative number with up to two decimals.');
    }
    const parts = text.split('.');
    const scaled = Number(parts[0]) * 100 + Number((parts[1] || '').padEnd(2, '0'));
    if (!Number.isSafeInteger(scaled) || scaled > maximum) throw new Error('Row ' + rowNumber + ': ' + field + ' is too large.');
    return scaled;
  }

  function parseExport(text) {
    const rows = parseCsv(text);
    if (rows.length < 2) throw new Error('CSV needs a header and at least one line.');
    const header = rows[0].map(value => value.trim().toLowerCase());
    if (new Set(header).size !== header.length) throw new Error('CSV has duplicate column names.');
    fields.forEach(field => {
      if (!header.includes(field)) throw new Error('Missing column: ' + field + '.');
    });
    const seen = new Set();
    return rows.slice(1).map((row, index) => {
      const rowNumber = index + 2;
      if (row.length !== header.length) throw new Error('Row ' + rowNumber + ': column count differs from header.');
      const record = {};
      fields.forEach(field => { record[field] = row[header.indexOf(field)].trim(); });
      if (!record.order_id || !record.line_id || record.order_id.length > 80 || record.line_id.length > 80) {
        throw new Error('Row ' + rowNumber + ': order_id and line_id are required and must be at most 80 characters.');
      }
      const key = JSON.stringify([record.order_id, record.line_id]);
      if (seen.has(key)) throw new Error('Row ' + rowNumber + ': duplicate order and line ID.');
      seen.add(key);
      const result = {
        orderId: record.order_id,
        lineId: record.line_id,
        description: record.description,
        hsn: record.hsn,
        rate: decimal(record.gst_percent, 'gst_percent', rowNumber, 10000)
      };
      moneyFields.forEach(field => { result[field] = decimal(record[field], field, rowNumber, 100000000000); });
      if (result.discount > result.gross) throw new Error('Row ' + rowNumber + ': discount exceeds gross.');
      return result;
    });
  }

  function totals(lines) {
    if (!lines.length) return null;
    const result = { gross: 0, discount: 0, tax: 0, total: 0 };
    lines.forEach(line => moneyFields.forEach(field => { result[field] += line[field]; }));
    return result;
  }

  function reconcile(ledgerText, invoiceText) {
    const ledger = parseExport(ledgerText);
    const invoice = parseExport(invoiceText);
    const groups = new Map();
    function add(line, side) {
      if (!groups.has(line.orderId)) groups.set(line.orderId, new Map());
      const lines = groups.get(line.orderId);
      if (!lines.has(line.lineId)) lines.set(line.lineId, { lineId: line.lineId, ledger: null, invoice: null });
      lines.get(line.lineId)[side] = line;
    }
    ledger.forEach(line => add(line, 'ledger'));
    invoice.forEach(line => add(line, 'invoice'));
    const orders = [];
    groups.forEach((lineMap, orderId) => {
      const lines = Array.from(lineMap.values()).map(line => {
        const issues = [];
        function issue(code, detail) { issues.push({ code, detail }); }
        ['ledger', 'invoice'].forEach(side => {
          const value = line[side];
          if (!value) {
            issue('MISSING_' + side.toUpperCase(), 'Line is missing from the ' + side + ' export.');
            return;
          }
          const expectedTax = Math.round((value.gross - value.discount) * value.rate / 10000);
          if (Math.abs(value.tax - expectedTax) > 1) {
            issue('TAX_MATH', side + ' tax differs from gross less discount times the stated GST rate.');
          }
          if (value.total !== value.gross - value.discount + value.tax) {
            issue('TOTAL_MATH', side + ' total differs from gross less discount plus tax.');
          }
        });
        if (line.ledger && line.invoice) {
          ['hsn', 'rate'].concat(moneyFields).forEach(field => {
            if (line.ledger[field] !== line.invoice[field]) {
              const labels = { hsn: 'HSN', rate: 'GST rate', gross: 'Gross', discount: 'Discount', tax: 'GST amount', total: 'Total' };
              issue(field.toUpperCase() + '_DIFF', labels[field] + ' differs between exports.');
            }
          });
        }
        return Object.assign({}, line, { issues });
      });
      const ledgerTotal = totals(lines.map(line => line.ledger).filter(Boolean));
      const invoiceTotal = totals(lines.map(line => line.invoice).filter(Boolean));
      const delta = ledgerTotal && invoiceTotal ? Object.fromEntries(moneyFields.map(field => [field, invoiceTotal[field] - ledgerTotal[field]])) : null;
      orders.push({ orderId, ledger: ledgerTotal, invoice: invoiceTotal, delta, lines, matched: lines.every(line => !line.issues.length) });
    });
    return {
      format: 'billproof/1',
      currency: 'INR',
      amountUnit: 'paise',
      rateUnit: 'basis points of percent',
      summary: { orders: orders.length, matched: orders.filter(order => order.matched).length, flagged: orders.filter(order => !order.matched).length },
      orders
    };
  }

  function csvCell(value) {
    let text = String(value == null ? '' : value);
    if (/^\s*[=+@-]/.test(text) && !/^-\d+\.\d{2}$/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }

  function summaryCsv(report) {
    const rows = [['order_id', 'status', 'ledger_total_inr', 'invoice_total_inr', 'difference_inr', 'issues']];
    const rupees = value => value == null ? '' : (value / 100).toFixed(2);
    report.orders.forEach(order => {
      const codes = Array.from(new Set(order.lines.flatMap(line => line.issues.map(issue => issue.code))));
      rows.push([order.orderId, order.matched ? 'matched' : 'review', rupees(order.ledger && order.ledger.total),
        rupees(order.invoice && order.invoice.total), rupees(order.delta && order.delta.total), codes.join('; ')]);
    });
    return rows.map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
  }

  return { parseCsv, parseExport, reconcile, summaryCsv };
});

