var test = require('node:test');
var assert = require('node:assert').strict;
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

function summarizeInvoice(figures) {
  return {
    subtotal: figures.subtotal,
    discount: figures.discount,
    tax: figures.tax,
    cgst: figures.cgst,
    sgst: figures.sgst,
    total: figures.total,
    lines: figures.rows.map(function (row) {
      return { gross: row.line, gstPercent: row.gstPercent, tax: row.lineTax };
    })
  };
}

test('invoice matches checkout for mixed HSN slabs and capped SAVE10', function () {
  var order = {
    coupon: 'SAVE10',
    items: [
      { name: 'Rice', price: 280, qty: 4, hsn: '1006' },
      { name: 'Spices', price: 560, qty: 2, hsn: '0904' }
    ]
  };
  var billed = pricing.computeTotals(order.items, order.coupon);
  var printed = invoice.computeInvoiceFigures(order);

  assert.equal(billed.discount, 150);
  assert.deepEqual(summarizeInvoice(printed), {
    subtotal: billed.subtotal,
    discount: billed.discount,
    tax: billed.tax,
    cgst: billed.cgst,
    sgst: billed.sgst,
    total: billed.total,
    lines: billed.lines.map(function (line) {
      return { gross: line.gross, gstPercent: line.gstPercent, tax: line.tax };
    })
  });
});

// These orders model the named scenarios without loading persisted orders.
// Omit gstRate where the fixture is meant to exercise HSN-only order lines.
test('CURRENT BEHAVIOUR: #1001 invoice uses the 5% and 12% HSN slabs', function () {
  var order = {
    id: 1001,
    coupon: '',
    items: [
      { name: 'Rice', price: 100, qty: 2, hsn: '1006' },
      { name: 'Spices', price: 100, qty: 1, hsn: '0904' }
    ]
  };
  var billed = pricing.computeTotals(order.items, order.coupon);
  var printed = invoice.computeInvoiceFigures(order);

  assert.deepEqual(billed.lines.map(function (line) { return line.gstPercent; }), [5, 12]);
  assert.equal(billed.tax, 22);
  assert.equal(billed.total, 322);
  assert.deepEqual(summarizeInvoice(printed), {
    subtotal: 300, discount: 0, tax: 22, cgst: 11, sgst: 11, total: 322,
    lines: [
      { gross: 200, gstPercent: 5, tax: 10 },
      { gross: 100, gstPercent: 12, tax: 12 }
    ]
  });
});

test('CURRENT BEHAVIOUR: #1002 invoice applies SAVE10 before GST', function () {
  var order = {
    id: 1002,
    coupon: 'SAVE10',
    items: [{ name: 'Rice', price: 200, qty: 3, hsn: '1006' }]
  };
  var billed = pricing.computeTotals(order.items, order.coupon);
  var printed = invoice.computeInvoiceFigures(order);

  assert.equal(billed.discount, 60);
  assert.equal(billed.tax, 27);
  assert.equal(billed.total, 567);
  assert.deepEqual(summarizeInvoice(printed), {
    subtotal: 600, discount: 60, tax: 27, cgst: 13.5, sgst: 13.5, total: 567,
    lines: [{ gross: 600, gstPercent: 5, tax: 27 }]
  });
});

test('CURRENT BEHAVIOUR: #1004 invoice applies the SAVE10 cap', function () {
  var order = {
    id: 1004,
    coupon: 'SAVE10',
    items: [{ name: 'Tea', price: 280, qty: 8, hsn: '0902' }]
  };
  var billed = pricing.computeTotals(order.items, order.coupon);
  var printed = invoice.computeInvoiceFigures(order);

  assert.equal(billed.subtotal, 2240);
  assert.equal(billed.discount, 150);
  assert.equal(billed.tax, 376.2);
  assert.equal(billed.total, 2466.2);
  assert.deepEqual(summarizeInvoice(printed), {
    subtotal: 2240, discount: 150, tax: 376.2, cgst: 188.1, sgst: 188.1, total: 2466.2,
    lines: [{ gross: 2240, gstPercent: 18, tax: 376.2 }]
  });
});

test('CURRENT BEHAVIOUR: #1008 invoice matches checkout at 18% with no coupon', function () {
  var order = {
    id: 1008,
    coupon: '',
    items: [
      { name: 'Tea', price: 75, qty: 2, hsn: '0902' },
      { name: 'Coffee', price: 200, qty: 1, hsn: '0901', gstRate: 18 }
    ]
  };
  var billed = pricing.computeTotals(order.items, order.coupon);
  var printed = invoice.computeInvoiceFigures(order);

  assert.deepEqual(summarizeInvoice(printed), {
    subtotal: 350, discount: 0, tax: 63, cgst: 31.5, sgst: 31.5, total: 413,
    lines: [
      { gross: 150, gstPercent: 18, tax: 27 },
      { gross: 200, gstPercent: 18, tax: 36 }
    ]
  });
  assert.equal(printed.discount, billed.discount);
  assert.equal(printed.tax, billed.tax);
  assert.equal(printed.cgst, billed.cgst);
  assert.equal(printed.sgst, billed.sgst);
  assert.equal(printed.total, billed.total);
});
