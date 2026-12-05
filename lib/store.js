var fs = require('fs');
var path = require('path');

var DB_FILE = process.env.SHOPLEDGER_DB_PATH || path.join(__dirname, '..', 'data', 'db.cleaned.json');

function ensureStructure(db) {
  if (!db.products) db.products = [];
  if (!db.orders) db.orders = [];
  if (!db.customers) db.customers = [];
  if (!db.settlements) db.settlements = [];
  if (!db.auditLog) db.auditLog = [];
  if (!db.nextOrderId) db.nextOrderId = 1001;
  if (!db.nextSettlementId) db.nextSettlementId = 501;
  return db;
}

exports.read = function () {
  var raw = fs.readFileSync(DB_FILE, 'utf8');
  var parsed = JSON.parse(raw);
  if (!parsed._preprocessing || parsed._preprocessing.version !== 1 || parsed._preprocessing.accepted !== true) {
    throw new Error('Database validation failed: run "npm run preprocess-data" before starting ShopLedger.');
  }
  ['products', 'customers', 'orders', 'settlements', 'auditLog'].forEach(function (key) {
    if (!Array.isArray(parsed[key])) {
      throw new Error('Database validation failed: expected "' + key + '" array in ' + DB_FILE);
    }
  });
  return ensureStructure(parsed);
};

exports.write = function (db) {
  ensureStructure(db);
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
};

exports.appendAudit = function (db, action, details) {
  if (!db.auditLog) db.auditLog = [];
  db.auditLog.unshift({
    ts: new Date().toISOString(),
    action: action,
    details: details || ''
  });
  if (db.auditLog.length > 100) {
    db.auditLog = db.auditLog.slice(0, 100);
  }
};
