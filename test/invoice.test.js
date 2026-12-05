var test = require('node:test');
var assert = require('node:assert/strict');
var pricing = require('../lib/pricing');
var invoice = require('../lib/invoice');

test('invoice uses order pricing for mixed GST rates and capped coupons', function () {
  var items = [
    { id: 1, name: 'Rice', hsn: '1006', price: 1000, qty: 2 },
    { id: 2, name: 'Tea', hsn: '0902', price: 500, qty: 1 }
  ];
  var totals = pricing.computeTotals(items, 'SAVE10');
  var figures = invoice.computeInvoiceFigures({ items: items, coupon: 'SAVE10' });
  assert.equal(figures.discount, totals.discount);
  assert.equal(figures.tax, totals.tax);
  assert.equal(figures.total, totals.total);
  assert.deepEqual(figures.rows.map(function (row) { return row.lineTax; }), totals.lines.map(function (line) { return line.tax; }));
});
