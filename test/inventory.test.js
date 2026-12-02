var test = require('node:test');
var assert = require('node:assert').strict;
var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

function product(stock, reserved) {
  return { id: 1, sku: 'RICE-1', name: 'Rice', hsn: '1006', price: 100, stock: stock, reserved: reserved };
}

function orderItem(p, qty) {
  return { id: p.id, sku: p.sku, name: p.name, hsn: p.hsn, price: p.price, qty: qty };
}

var lastUnitError = { ok: false, msg: 'Rice is out of stock (1 sellable available)' };

test('accepts quantity one with one sellable unit', function () {
  var p = product(1, 0);
  assert.deepEqual(inventory.check([p], [orderItem(p, 1)]), { ok: true });
});

test('CURRENT BEHAVIOUR: rejects quantity two with one sellable unit', function () {
  var p = product(1, 0);
  assert.deepEqual(inventory.check([p], [orderItem(p, 2)]), lastUnitError);
});

test('CURRENT BEHAVIOUR: accepts quantity zero with one sellable unit', function () {
  var p = product(1, 0);
  assert.deepEqual(inventory.check([p], [orderItem(p, 0)]), { ok: true });
});

test('allows the last sellable unit with three of four units reserved', function () {
  var p = product(4, 3);
  assert.equal(inventory.getSellableStock(p), 1);
  assert.deepEqual(inventory.check([p], [orderItem(p, 1)]), { ok: true });
});

test('cancelling a pending order restores stock and preserves reservations', function () {
  var p = product(4, 2);
  var items = [orderItem(p, 1)];
  var db = { products: [p], orders: [] };

  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 4, reserved: 2 });
  assert.deepEqual(inventory.check(db.products, items), { ok: true });
  inventory.reserve(db.products, items);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 3, reserved: 2 });
  db.orders.push({ id: 1001, status: 'pending', paymentMode: 'cash', items: items });

  var result = orders.cancel(db, 1001, 'Test cancellation');

  assert.equal(result.ok, true);
  assert.equal(db.orders[0].status, 'cancelled');
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 4, reserved: 2 });
});

test('sells exactly the available stock and restores it only once on cancellation', function () {
  var p = product(4, 3);
  var items = [orderItem(p, 1)];
  var db = { products: [p], orders: [{ id: 1001, status: 'pending', paymentMode: 'cash', items: items }] };
  var canBuyLastUnit = inventory.check(db.products, items).ok;
  var canBuyTwo = inventory.check(db.products, [orderItem(p, 2)]).ok;
  var canBuyTwoOnSeparateLines = inventory.check(db.products, items.concat(items)).ok;

  inventory.reserve(db.products, items);
  var afterReserve = p.stock;
  var cancelled = orders.cancel(db, 1001).ok;
  var afterCancel = p.stock;
  var cancelledAgain = orders.cancel(db, 1001).ok;

  assert.deepEqual({
    canBuyLastUnit: canBuyLastUnit,
    canBuyTwo: canBuyTwo,
    canBuyTwoOnSeparateLines: canBuyTwoOnSeparateLines,
    afterReserve: afterReserve,
    cancelled: cancelled,
    afterCancel: afterCancel,
    cancelledAgain: cancelledAgain,
    finalStock: p.stock,
    reserved: p.reserved
  }, {
    canBuyLastUnit: true,
    canBuyTwo: false,
    canBuyTwoOnSeparateLines: false,
    afterReserve: 3,
    cancelled: true,
    afterCancel: 4,
    cancelledAgain: false,
    finalStock: 4,
    reserved: 3
  });
});
