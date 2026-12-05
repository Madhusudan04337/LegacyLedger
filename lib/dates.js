// Date utilities for ShopLedger (Indian DD/MM/YYYY format)

function pad2(n) {
  return ('0' + n).slice(-2);
}

exports.today = function () {
  var d = new Date();
  return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear();
};

// Accept stored DD/MM/YYYY and date-input YYYY-MM-DD values. Return
// a sortable calendar key, or an empty string for invalid dates.
exports.normalizeDateKey = function (str) {
  if (!str) return '';
  var s = String(str).trim();
  var parts;
  var day;
  var month;
  var year;

  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    parts = s.split('-');
    year = Number(parts[0]);
    month = Number(parts[1]);
    day = Number(parts[2]);
  } else if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) {
    parts = s.split('/');
    day = Number(parts[0]);
    month = Number(parts[1]);
    year = Number(parts[2]);
  } else {
    return '';
  }

  var parsed = new Date(Date.UTC(year, month - 1, day));
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) {
    return '';
  }

  return String(year).padStart(4, '0') + pad2(month) + pad2(day);
};

exports.getFiscalYear = function (dateStr) {
  var s = exports.normalizeDateKey(dateStr);
  if (!s) return 'FY21-22';
  var year = parseInt(s.slice(0, 4), 10);
  var month = parseInt(s.slice(4, 6), 10);
  if (month >= 4) {
    return 'FY' + String(year).slice(-2) + '-' + String(year + 1).slice(-2);
  }
  return 'FY' + String(year - 1).slice(-2) + '-' + String(year).slice(-2);
};
