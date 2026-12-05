var invoiceId = new URLSearchParams(window.location.search).get('id');
var message = document.getElementById('message');
var frame = document.getElementById('invoice');

if (!/^\d+$/.test(invoiceId || '')) {
  message.textContent = 'Invoice not found. Open an invoice from Order History.';
} else {
  fetch('/orders/' + encodeURIComponent(invoiceId) + '/invoice').then(function (response) {
    if (!response.ok) throw new Error('Invoice could not be loaded.');
    return response.text();
  }).then(function (html) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var viewport = doc.createElement('meta');
    viewport.name = 'viewport';
    viewport.content = 'width=device-width, initial-scale=1';
    doc.head.appendChild(viewport);
    var style = doc.createElement('link');
    style.rel = 'stylesheet';
    style.href = '/css/invoice.css';
    doc.head.appendChild(style);
    frame.srcdoc = '<!doctype html>' + doc.documentElement.outerHTML;
    frame.hidden = false;
    message.hidden = true;
  }).catch(function () {
    message.textContent = 'Invoice could not be loaded. Please return to Order History and try again.';
  });
}
