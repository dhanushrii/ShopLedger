var test = require('node:test');
var assert = require('node:assert').strict;
var orders = require('../lib/orders');
var dates = require('../lib/dates');
var ledger = require('../lib/ledger');

var orderDb = {
  orders: [
    { id: 1, date: '15/03/2022' },
    { id: 2, date: '30/01/2022' },
    { id: 3, date: '28/12/2021' }
  ]
};

test('default order history sorts newest first across months and years', function () {
  assert.deepEqual(orders.list(orderDb).map(function (order) {
    return order.date;
  }), ['15/03/2022', '30/01/2022', '28/12/2021']);
});

test('January date-picker range excludes December and March orders', function () {
  var history = orders.list(orderDb, { from: '2022-01-01', to: '2022-01-31' });
  assert.deepEqual(history.map(function (order) {
    return order.date;
  }), ['30/01/2022']);
});

test('CURRENT BEHAVIOUR: normalizeDateKey trims dates and returns day-first keys', function () {
  assert.equal(dates.normalizeDateKey(' 2022-03-15 '), '15/03/2022');
  assert.equal(dates.normalizeDateKey('2022-01-30'), '30/01/2022');
  assert.equal(dates.normalizeDateKey(' 28/12/2021 '), '28/12/2021');
  assert.equal(dates.normalizeDateKey(''), '');
});

function settlementDb() {
  return {
    customers: [{
      id: 1,
      name: 'Test Customer',
      openingBalance: 0,
      totalBilled: 2432.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    settlements: [],
    nextSettlementId: 501
  };
}

test('CURRENT BEHAVIOUR: numeric settlement adds 500 and reduces the balance', function () {
  var db = settlementDb();
  var result = ledger.recordSettlement(db, 1, 500);

  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(result.settlement.amount, 500);
  assert.deepEqual(db.settlements, [result.settlement]);
  assert.equal(db.nextSettlementId, 502);
});

test('string settlement adds 500 numerically and reduces the balance', function () {
  var db = settlementDb();
  var result = ledger.recordSettlement(db, 1, '500');

  assert.equal(result.ok, true);
  assert.equal(db.customers[0].totalSettled, 1700);
  assert.equal(db.customers[0].balance, 732.01);
  assert.equal(result.settlement.amount, 500);
  assert.deepEqual(db.settlements, [result.settlement]);
  assert.equal(db.nextSettlementId, 502);
});

[
  { name: 'zero', amount: 0 },
  { name: 'negative', amount: -500 }
].forEach(function (input) {
  test('CURRENT BEHAVIOUR: rejects a ' + input.name + ' settlement without changing the ledger', function () {
    var db = settlementDb();
    var result = ledger.recordSettlement(db, 1, input.amount);

    assert.deepEqual(result, { ok: false, error: 'Settlement amount must be greater than zero' });
    assert.deepEqual(db, settlementDb());
  });
});

test('rejects non-numeric text without changing the ledger', function () {
  var db = settlementDb();
  var result = ledger.recordSettlement(db, 1, 'invalid');

  assert.deepEqual(result, { ok: false, error: 'Settlement amount must be greater than zero' });
  assert.deepEqual(db, settlementDb());
});

test('sorts and filters by calendar date and validates Khata payments', function () {
  var db = settlementDb();
  var payment = ledger.recordSettlement(db, 1, '500');
  var invalid = ledger.recordSettlement(db, 1, 'invalid');
  var january = orders.list(orderDb, { from: '2022-01-01', to: '2022-01-30' });

  assert.deepEqual({
    newestFirst: orders.list(orderDb).map(function (order) { return order.id; }),
    january: january.map(function (order) { return order.id; }),
    paymentAccepted: payment.ok,
    settled: db.customers[0].totalSettled,
    balance: db.customers[0].balance,
    invalidAccepted: invalid.ok,
    payments: db.settlements.map(function (entry) { return entry.amount; })
  }, {
    newestFirst: [1, 2, 3],
    january: [2],
    paymentAccepted: true,
    settled: 1700,
    balance: 732.01,
    invalidAccepted: false,
    payments: [500]
  });
});
