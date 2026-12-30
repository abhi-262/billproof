'use strict';

const byId = id => document.getElementById(id);
const money = paise => paise == null ? '—' : new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', minimumFractionDigits: 2
}).format(paise / 100);
const signedMoney = paise => paise == null ? '—' : (paise > 0 ? '+' : '') + money(paise);

let report;
let selectedId;
let sourceLabel = 'Synthetic demo';

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content != null) node.textContent = content;
  return node;
}

function message(text, error) {
  const node = byId('message');
  node.textContent = text;
  node.className = error ? 'message error' : 'message';
}

function visibleOrders() {
  const filter = byId('filter').value;
  return report.orders.filter(order => filter === 'all' || (filter === 'matched' ? order.matched : !order.matched));
}

function renderQueue() {
  const list = byId('order-list');
  list.replaceChildren();
  const orders = visibleOrders();
  if (!orders.some(order => order.orderId === selectedId)) selectedId = orders[0] ? orders[0].orderId : null;
  if (!orders.length) list.append(element('p', 'empty', 'No orders match this filter.'));
  orders.forEach(order => {
    const button = element('button', 'order-row' + (order.orderId === selectedId ? ' selected' : ''));
    button.type = 'button';
    button.setAttribute('aria-pressed', String(order.orderId === selectedId));
    const left = element('span', 'order-label');
    left.append(element('strong', '', order.orderId), element('small', order.matched ? 'green' : 'amber', order.matched ? 'Matched' : 'Needs review'));
    const amount = element('span', 'difference', signedMoney(order.delta && order.delta.total));
    button.append(left, amount);
    button.addEventListener('click', () => {
      selectedId = order.orderId;
      renderQueue();
      renderDetail();
    });
    list.append(button);
  });
}

function renderDetail() {
  const detail = byId('detail-content');
  detail.replaceChildren();
  const order = report.orders.find(item => item.orderId === selectedId);
  if (!order) {
    detail.append(element('p', 'empty', 'Select an order to inspect its lines.'));
    return;
  }
  detail.append(element('p', 'eyebrow', 'ORDER DETAIL'), element('h3', '', order.orderId));
  detail.append(element('p', 'detail-note', order.matched ? 'The supplied lines agree and pass the arithmetic checks.' : 'Review the flagged lines against the source exports.'));
  const comparison = element('div', 'comparison');
  [['Checkout', order.ledger && order.ledger.total], ['Invoice', order.invoice && order.invoice.total], ['Difference', order.delta && order.delta.total]].forEach(([label, value]) => {
    const card = element('div', 'comparison-card');
    card.append(element('span', '', label), element('strong', '', label === 'Difference' ? signedMoney(value) : money(value)));
    comparison.append(card);
  });
  detail.append(comparison);
  const tableWrap = element('div', 'line-table-wrap');
  const table = element('table', 'line-table');
  const head = element('thead');
  const heading = element('tr');
  ['Line', 'Checkout GST', 'Invoice GST', 'Discount change', 'Findings'].forEach(label => heading.append(element('th', '', label)));
  head.append(heading);
  const body = element('tbody');
  order.lines.forEach(line => {
    const row = element('tr');
    const name = element('td');
    const description = (line.ledger || line.invoice).description;
    name.append(element('strong', '', line.lineId), element('small', '', description));
    row.append(name);
    ['ledger', 'invoice'].forEach(side => {
      const cell = element('td');
      const value = line[side];
      if (value) {
        cell.append(element('strong', '', (value.rate / 100).toFixed(2) + '%'), element('small', '', money(value.tax)),
          element('small', '', 'HSN ' + (value.hsn || '—')), element('small', '', 'Total ' + money(value.total)));
      } else cell.textContent = 'Missing';
      row.append(cell);
    });
    const discount = line.ledger && line.invoice ? line.invoice.discount - line.ledger.discount : null;
    row.append(element('td', '', signedMoney(discount)));
    const findings = element('td');
    if (!line.issues.length) findings.append(element('span', 'green', 'Matched'));
    else line.issues.forEach(issue => {
      const item = element('div', 'finding');
      item.append(element('strong', '', issue.code.replaceAll('_', ' ')), element('small', '', issue.detail));
      findings.append(item);
    });
    row.append(findings);
    body.append(row);
  });
  table.append(head, body);
  tableWrap.append(table);
  detail.append(tableWrap);
}

function render() {
  byId('metric-orders').textContent = report.summary.orders;
  byId('metric-matched').textContent = report.summary.matched;
  byId('metric-flagged').textContent = report.summary.flagged;
  renderQueue();
  renderDetail();
}

function loadDemo() {
  report = BillProof.reconcile(BillProofDemo.ledger, BillProofDemo.invoice);
  selectedId = null;
  sourceLabel = 'Synthetic demo';
  byId('filter').value = 'all';
  byId('import-form').reset();
  byId('import-panel').hidden = true;
  byId('import-toggle').setAttribute('aria-expanded', 'false');
  message(sourceLabel + ' loaded. Select an order to inspect its findings.');
  render();
}

byId('import-toggle').addEventListener('click', () => {
  const panel = byId('import-panel');
  panel.hidden = !panel.hidden;
  byId('import-toggle').setAttribute('aria-expanded', String(!panel.hidden));
});
byId('demo-reset').addEventListener('click', loadDemo);
byId('filter').addEventListener('change', () => { renderQueue(); renderDetail(); });
byId('import-form').addEventListener('submit', async event => {
  event.preventDefault();
  const ledger = byId('ledger-file').files[0];
  const invoice = byId('invoice-file').files[0];
  if (!ledger || !invoice) return;
  try {
    if (ledger.size > 2000000 || invoice.size > 2000000) throw new Error('Each CSV must be at most 2 MB.');
    const texts = await Promise.all([ledger.text(), invoice.text()]);
    const next = BillProof.reconcile(texts[0], texts[1]);
    report = next;
    selectedId = null;
    sourceLabel = 'Imported exports';
    byId('filter').value = 'all';
    message(sourceLabel + ' compared. Files remain in this browser.');
    render();
  } catch (error) {
    message('Import failed. ' + error.message + ' Previous results remain visible.', true);
  }
});

function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = element('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
byId('export-csv').addEventListener('click', () => download('billproof-summary.csv', BillProof.summaryCsv(report), 'text/csv;charset=utf-8'));
byId('export-json').addEventListener('click', () => download('billproof-evidence.json', JSON.stringify({
  source: sourceLabel, generatedAt: new Date().toISOString(), report
}, null, 2), 'application/json'));

loadDemo();

