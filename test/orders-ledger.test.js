var test = require('node:test');
var assert = require('node:assert/strict');
var dates = require('../lib/dates');
var ledger = require('../lib/ledger');
var orders = require('../lib/orders');

function ordersDb() {
  return {
    orders: [
      { id: 1, date: '15/03/2022', customer: 'A' },
      { id: 2, date: '30/01/2022', customer: 'B' },
      { id: 3, date: '28/12/2021', customer: 'C' }
    ]
  };
}

function settlementDb() {
  return {
    customers: [{
      id: 1,
      name: 'Meera',
      openingBalance: 0,
      totalBilled: 2432.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    nextSettlementId: 501,
    settlements: []
  };
}

test('orders.list sorts DD/MM/YYYY dates newest first by real date', function () {
  assert.deepEqual(orders.list(ordersDb()).map(function (order) {
    return order.id;
  }), [1, 2, 3]);
});

test('orders.list applies YYYY-MM-DD from and to filters by real date', function () {
  assert.deepEqual(orders.list(ordersDb(), { from: '2022-01-01' }).map(function (order) {
    return order.id;
  }), [1, 2]);
  assert.deepEqual(orders.list(ordersDb(), { to: '2022-02-01' }).map(function (order) {
    return order.id;
  }), [2, 3]);
});

test('dates.normalizeDateKey creates a real-date-sortable key for both supported formats', function () {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '20220315');
  assert.equal(dates.normalizeDateKey(' 15/03/2022 '), '20220315');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: ledger.recordSettlement with a numeric amount updates Meera totals numerically', function () {
  var db = settlementDb();
  var result = ledger.recordSettlement(db, 1, 500, 'upi', 'Paid');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('ledger.recordSettlement converts a string amount before updating Meera totals', function () {
  var db = settlementDb();
  var result = ledger.recordSettlement(db, 1, '500', 'upi', 'Paid');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: ledger.recordSettlement rejects zero and negative amounts', function () {
  var zeroDb = settlementDb();
  var negativeDb = settlementDb();

  assert.deepEqual(ledger.recordSettlement(zeroDb, 1, 0), {
    ok: false,
    error: 'Settlement amount must be greater than zero'
  });
  assert.deepEqual(ledger.recordSettlement(negativeDb, 1, -500), {
    ok: false,
    error: 'Settlement amount must be greater than zero'
  });
  assert.equal(zeroDb.customers[0].totalSettled, 1200);
  assert.equal(negativeDb.customers[0].totalSettled, 1200);
});

test('ledger.recordSettlement rejects a non-numeric string without changing customer totals', function () {
  var db = settlementDb();
  var result = ledger.recordSettlement(db, 1, 'invalid');

  assert.deepEqual(result, {
    ok: false,
    error: 'Settlement amount must be greater than zero'
  });
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
});

test('orders.list sorts DD/MM/YYYY dates newest first and filters YYYY-MM-DD ranges by real date', function () {
  assert.deepEqual(orders.list(ordersDb()).map(function (order) {
    return order.id;
  }), [1, 2, 3]);
  assert.deepEqual(orders.list(ordersDb(), { from: '2022-01-01' }).map(function (order) {
    return order.id;
  }), [1, 2]);
  assert.deepEqual(orders.list(ordersDb(), { to: '2022-02-01' }).map(function (order) {
    return order.id;
  }), [2, 3]);
});

test('dates.normalizeDateKey returns a real-date-sortable key for both supported formats', function () {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '20220315');
  assert.equal(dates.normalizeDateKey('15/03/2022'), '20220315');
});

test('ledger.recordSettlement converts JSON string amounts to numbers and rejects invalid amounts', function () {
  var settledDb = settlementDb();
  var settled = ledger.recordSettlement(settledDb, 1, '500', 'upi', 'Paid');

  assert.equal(settled.ok, true);
  assert.equal(settled.customer.totalSettled, 1700);
  assert.equal(settled.customer.balance, 732.01);
  assert.equal(settled.settlement.amount, 500);

  [0, -500, 'invalid'].forEach(function (amount) {
    var db = settlementDb();
    assert.deepEqual(ledger.recordSettlement(db, 1, amount), {
      ok: false,
      error: 'Settlement amount must be greater than zero'
    });
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.customers[0].balance, 1232.01);
  });
});
