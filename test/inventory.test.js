var test = require('node:test');
var assert = require('node:assert/strict');
var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

test('the last sellable unit can be sold without consuming reserved stock', function () {
  var products = [
    { id: 101, name: 'Unreserved product', stock: 1, reserved: 0 },
    { id: 202, name: 'Reserved product', stock: 4, reserved: 3 }
  ];

  products.forEach(function (product) {
    var items = [{ id: product.id, qty: 1 }];
    assert.equal(inventory.check(products, items).ok, true);
    assert.equal(inventory.check(products, [{ id: product.id, qty: 2 }]).ok, false);
    inventory.reserve(products, items);
    assert.equal(inventory.getSellableStock(product), 0);
    assert.equal(product.stock, product.reserved);
    assert.equal(inventory.check(products, items).ok, false);
  });
});

test('cancellation restores sold stock once and preserves reservations', function () {
  var product = { id: 303, name: 'Product', stock: 4, reserved: 3 };
  var items = [{ id: product.id, qty: 1 }];
  var db = { products: [product], orders: [{ id: 1, status: 'pending', items: items }] };
  inventory.reserve(db.products, items);
  assert.equal(inventory.getSellableStock(product), 0);
  assert.equal(orders.cancel(db, 1).ok, true);
  assert.equal(product.stock, 4);
  assert.equal(product.reserved, 3);
  assert.equal(inventory.getSellableStock(product), 1);
  assert.equal(orders.cancel(db, 1).ok, false);
  assert.equal(product.stock, 4);
});
