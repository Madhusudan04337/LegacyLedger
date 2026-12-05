var dates = require('./dates');

function round2(n) {
  return Math.round((Number(n) + 1e-9) * 100) / 100;
}

function findCustomer(db, id) {
  if (!id || !db.customers) return null;
  for (var i = 0; i < db.customers.length; i++) {
    if (db.customers[i].id == id) return db.customers[i];
  }
  return null;
}

function money(value) {
  var n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function getBalance(customer) {
  return round2(money(customer.openingBalance) + money(customer.totalBilled) - money(customer.totalSettled));
}

exports.findCustomer = findCustomer;

exports.listCustomers = function (db) {
  return (db.customers || []).map(function (c) {
    return {
      id: c.id,
      name: c.name,
      phone: c.phone,
      type: c.type || 'Retail',
      gstin: c.gstin || '',
      creditLimit: c.creditLimit || 5000,
      openingBalance: money(c.openingBalance),
      totalBilled: money(c.totalBilled),
      totalSettled: money(c.totalSettled),
      balance: getBalance(c)
    };
  });
};

// Called when an order is placed with paymentMode === 'khata'
exports.chargeOrderToKhata = function (db, customerId, orderTotal) {
  var c = findCustomer(db, customerId);
  if (!c) return { ok: false, error: 'Customer account not found for Khata billing' };

  var amount = Number(orderTotal);
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, error: 'Order total must be greater than zero' };
  }

  var currentBalance = getBalance(c);
  var projected = round2(currentBalance + amount);

  if (c.creditLimit && projected > c.creditLimit) {
    return {
      ok: false,
      error: 'Khata credit limit exceeded for ' + c.name + ' (Limit: ₹' + c.creditLimit + ', Projected: ₹' + projected.toFixed(2) + ')'
    };
  }

  c.totalBilled = round2(money(c.totalBilled) + amount);
  c.balance = getBalance(c);
  return { ok: true, customer: c };
};

exports.reverseOrderDebit = function (db, customerId, orderTotal) {
  var c = findCustomer(db, customerId);
  if (!c) return;
  c.totalBilled = Math.max(0, round2(money(c.totalBilled) - Number(orderTotal)));
  c.balance = getBalance(c);
};

// Records a customer payment settling their outstanding Khata balance
exports.recordSettlement = function (db, customerId, amount, mode, note) {
  var c = findCustomer(db, customerId);
  if (!c) return { ok: false, error: 'Customer not found' };

  var settlementAmount = Number(amount);
  if (!Number.isFinite(settlementAmount) || settlementAmount <= 0) {
    return { ok: false, error: 'Settlement amount must be greater than zero' };
  }

  var currentBalance = getBalance(c);
  if (currentBalance <= 0) {
    return { ok: false, error: 'Customer has no outstanding Khata balance' };
  }
  if (settlementAmount > currentBalance) {
    return { ok: false, error: 'Settlement amount cannot exceed the outstanding balance of ₹' + currentBalance.toFixed(2) };
  }

  // Update customer ledger totals
  c.totalSettled = round2(money(c.totalSettled) + settlementAmount);
  c.balance = getBalance(c);

  var entry = {
    id: db.nextSettlementId++,
    customerId: c.id,
    customerName: c.name,
    date: dates.today(),
    amount: settlementAmount,
    mode: mode || 'upi',
    note: note || 'Khata settlement'
  };

  if (!db.settlements) db.settlements = [];
  db.settlements.unshift(entry);

  return {
    ok: true,
    settlement: entry,
    customer: c
  };
};
