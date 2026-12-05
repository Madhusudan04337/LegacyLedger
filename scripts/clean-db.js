var fs = require('fs');
var path = require('path');

var inputPath = path.resolve(process.argv[2] || path.join(__dirname, '..', 'data', 'db.json'));
var outputPath = path.resolve(process.argv[3] || path.join(__dirname, '..', 'data', 'db.cleaned.json'));

function cleanEmptyValues(value, location, report) {
  if (Array.isArray(value)) {
    return value.map(function (item, index) {
      return cleanEmptyValues(item, location + '[' + index + ']', report);
    });
  }
  if (!value || typeof value !== 'object') return value;

  var result = {};
  Object.keys(value).forEach(function (key) {
    var item = value[key];
    if (item === '' || item === null || typeof item === 'undefined') {
      report.emptyValuesRemoved++;
      return;
    }
    result[key] = cleanEmptyValues(item, location + '.' + key, report);
  });
  return result;
}

function numericString(value) {
  if (typeof value !== 'string') return null;
  var clean = value.trim();
  if (!clean || !/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(clean)) return null;
  var number = Number(clean);
  return Number.isFinite(number) ? number : null;
}

function convertKnownNumericFields(db, report) {
  var fields = {
    products: ['id', 'price', 'stock', 'reserved', 'reorderLevel'],
    customers: ['id', 'creditLimit', 'openingBalance', 'totalBilled', 'totalSettled', 'balance'],
    orders: ['id', 'customerId', 'subtotal', 'discount', 'tax', 'total'],
    settlements: ['id', 'customerId', 'amount']
  };

  var nestedNumericFields = ['id', 'productId', 'customerId', 'qty', 'quantity', 'price', 'gstRate', 'subtotal', 'discount', 'tax', 'total'];
  function convertNested(value) {
    if (Array.isArray(value)) return value.forEach(convertNested);
    if (!value || typeof value !== 'object') return;
    Object.keys(value).forEach(function (key) {
      if (nestedNumericFields.indexOf(key) !== -1) {
        var converted = numericString(value[key]);
        if (converted !== null) {
          value[key] = converted;
          report.numericStringsConverted++;
        }
      }
      convertNested(value[key]);
    });
  }

  Object.keys(fields).forEach(function (collection) {
    (db[collection] || []).forEach(function (row, index) {
      fields[collection].forEach(function (field) {
        if (!Object.prototype.hasOwnProperty.call(row, field)) return;
        var converted = numericString(row[field]);
        if (converted === null) return;
        row[field] = converted;
        report.numericStringsConverted++;
      });
    });
  });

  ['nextOrderId', 'nextSettlementId'].forEach(function (field) {
    var converted = numericString(db[field]);
    if (converted !== null) {
      db[field] = converted;
      report.numericStringsConverted++;
    }
  });
  convertNested(db.orders || []);
}

function reconcileKhata(source, db, report) {
  (db.customers || []).forEach(function (customer) {
    var original = (source.customers || []).filter(function (c) {
      return Number(c.id) === Number(customer.id);
    })[0] || {};
    var settled = (db.settlements || []).reduce(function (sum, entry) {
      return Number(entry.customerId) === Number(customer.id) ? sum + Number(entry.amount || 0) : sum;
    }, 0);
    var billed = (db.orders || []).reduce(function (sum, order) {
      return Number(order.customerId) === Number(customer.id) && order.paymentMode === 'khata' && order.status !== 'cancelled'
        ? sum + Number(order.total || 0)
        : sum;
    }, 0);

    var originalSettled = Number(original.totalSettled || 0);
    var originalBilled = Number(original.totalBilled || 0);
    if (!Number.isFinite(originalSettled) || Math.abs(originalSettled - settled) >= 0.01) {
      report.repairedAggregates.push({
        customerId: customer.id,
        customer: customer.name,
        message: 'Stored totalSettled differs from the sum of settlement history; cleaned value is derived from settlement rows.',
        storedTotalSettled: original.totalSettled,
        derivedTotalSettled: Math.round((settled + Number.EPSILON) * 100) / 100
      });
    }
    if (!Number.isFinite(originalBilled) || Math.abs(originalBilled - billed) >= 0.01) {
      report.repairedAggregates.push({
        customerId: customer.id,
        customer: customer.name,
        message: 'Stored totalBilled differs from active Khata orders; cleaned value is derived from order history.',
        storedTotalBilled: original.totalBilled,
        derivedTotalBilled: Math.round((billed + Number.EPSILON) * 100) / 100
      });
    }

    customer.totalSettled = Math.round((settled + Number.EPSILON) * 100) / 100;
    customer.totalBilled = Math.round((billed + Number.EPSILON) * 100) / 100;
    customer.balance = Math.round((Number(customer.openingBalance || 0) + billed - settled + Number.EPSILON) * 100) / 100;

    var balance = customer.balance;
    if (!Number.isFinite(balance) || balance < 0) {
      report.blockers.push({
        customerId: customer.id,
        customer: customer.name,
        message: 'Negative or invalid balance; check opening balance, billed total, and settlement history.',
        openingBalance: customer.openingBalance,
        totalBilled: customer.totalBilled,
        totalSettled: customer.totalSettled
      });
    }
  });
}

function validateReferences(db, report) {
  var productIds = new Set((db.products || []).map(function (p) { return Number(p.id); }));
  var customerIds = new Set((db.customers || []).map(function (c) { return Number(c.id); }));
  (db.orders || []).forEach(function (order) {
    if (order.customerId && !customerIds.has(Number(order.customerId))) {
      report.blockers.push({ orderId: order.id, message: 'Order references a missing customer.', customerId: order.customerId });
    }
    (order.items || []).forEach(function (item) {
      if (!productIds.has(Number(item.id || item.productId))) {
        report.blockers.push({ orderId: order.id, message: 'Order line references a missing product.', productId: item.id || item.productId });
      }
    });
  });
  (db.settlements || []).forEach(function (entry) {
    if (!customerIds.has(Number(entry.customerId))) {
      report.blockers.push({ settlementId: entry.id, message: 'Settlement references a missing customer.', customerId: entry.customerId });
    }
  });
}

var source = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
var report = { emptyValuesRemoved: 0, numericStringsConverted: 0, repairedAggregates: [], blockers: [] };
var cleaned = cleanEmptyValues(source, '$', report);
convertKnownNumericFields(cleaned, report);
reconcileKhata(source, cleaned, report);
validateReferences(cleaned, report);

function validateCollections(db) {
  ['products', 'customers', 'orders', 'settlements', 'auditLog'].forEach(function (name) {
    if (!Array.isArray(db[name])) report.blockers.push('Expected "' + name + '" to be an array.');
  });

  var collections = [
    ['products', 'id'], ['customers', 'id'], ['orders', 'id'], ['settlements', 'id']
  ];
  collections.forEach(function (spec) {
    var seen = new Set();
    (db[spec[0]] || []).forEach(function (row) {
      var id = Number(row[spec[1]]);
      if (!Number.isInteger(id)) report.blockers.push(spec[0] + ' contains a missing or invalid ' + spec[1] + '.');
      else if (seen.has(id)) report.blockers.push(spec[0] + ' contains duplicate id ' + id + '.');
      seen.add(id);
    });
  });

  (db.products || []).forEach(function (p) {
    ['price', 'stock'].forEach(function (field) {
      if (!Number.isFinite(Number(p[field])) || Number(p[field]) < 0) report.blockers.push('Product ' + p.id + ' has invalid ' + field + '.');
    });
  });
  (db.orders || []).forEach(function (order) {
    if (!Array.isArray(order.items) || !order.items.length) report.blockers.push('Order ' + order.id + ' has no valid line items.');
    (order.items || []).forEach(function (item) {
      if (!Number.isInteger(Number(item.qty)) || Number(item.qty) < 1) report.blockers.push('Order ' + order.id + ' has an invalid line quantity.');
      if (!Number.isFinite(Number(item.price)) || Number(item.price) < 0) report.blockers.push('Order ' + order.id + ' has an invalid line price.');
    });
  });
  (db.settlements || []).forEach(function (entry) {
    if (!Number.isFinite(Number(entry.amount)) || Number(entry.amount) <= 0) report.blockers.push('Settlement ' + entry.id + ' has an invalid amount.');
  });
}

validateCollections(cleaned);

if (report.blockers.length) {
  console.error(JSON.stringify({ input: inputPath, output: outputPath, accepted: false, report: report }, null, 2));
  process.exitCode = 1;
} else {
  cleaned._preprocessing = { version: 1, accepted: true };
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(cleaned, null, 2) + '\n');
  console.log(JSON.stringify({ input: inputPath, output: outputPath, accepted: true, report: report }, null, 2));
}
