/**
 * Daily purchase order follow-up.
 *
 * Reads the POs and Invoices sheets, updates the status of every PO and
 * emails one list of pending POs to each warehouse.
 *
 * Sheets needed: POs, Invoices, Warehouses, Log (see README)
 */

const EXPIRY_ALERT_DAYS = 3;

function runDailyFollowUp() {
  const ss = SpreadsheetApp.getActive();
  const today = startOfDay(new Date());

  const poSheet = ss.getSheetByName('POs');
  const pos = readTable(poSheet);
  const invoices = readTable(ss.getSheetByName('Invoices'));
  const warehouses = readTable(ss.getSheetByName('Warehouses'));

  const invoicedQty = sumInvoices(invoices);
  pos.forEach(po => {
    po.status = getStatus(po, invoicedQty, today);
    po.pending_qty = Number(po.qty) - (invoicedQty[cleanPo(po.po_number)] || 0);
  });
  writeStatus(poSheet, pos);

  warehouses.forEach(w => {
    const pending = pos.filter(po =>
      po.warehouse === w.warehouse && (po.status === 'Pending' || po.status === 'Expiring soon'));
    if (pending.length === 0) return;
    if (alreadySentToday(ss, w.warehouse, today)) return;

    MailApp.sendEmail({
      to: w.email,
      subject: makeSubject(w.warehouse, pending),
      htmlBody: makeEmail(pending, today),
    });
    ss.getSheetByName('Log').appendRow([today, w.warehouse, pending.length]);
  });
}

/** Run once to start the 9 AM daily trigger. */
function createTrigger() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'runDailyFollowUp')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('runDailyFollowUp').timeBased().everyDays(1).atHour(9).create();
}

// ---------- rules ----------

/** One PO can have more than one invoice, so add them up. */
function sumInvoices(invoices) {
  const total = {};
  invoices.forEach(i => {
    const key = cleanPo(i.po_number);
    total[key] = (total[key] || 0) + Number(i.qty);
  });
  return total;
}

function getStatus(po, invoicedQty, today) {
  if (String(po.cancelled).toLowerCase() === 'yes') return 'Cancelled';
  const done = invoicedQty[cleanPo(po.po_number)] || 0;
  if (done >= Number(po.qty)) return 'Invoiced';
  const daysLeft = daysBetween(today, po.expiry_date);
  if (daysLeft < 0) return done > 0 ? 'Closed short' : 'Expired';
  if (daysLeft <= EXPIRY_ALERT_DAYS) return 'Expiring soon';
  return 'Pending';
}

/** PO numbers come with spaces, quotes or small letters from different systems. */
function cleanPo(value) {
  return String(value).replace(/[^A-Za-z0-9]/g, '').toUpperCase();
}

// ---------- email ----------

function makeSubject(warehouse, pending) {
  const urgent = pending.filter(po => po.status === 'Expiring soon').length;
  const start = urgent > 0 ? `[URGENT ${urgent}] ` : '';
  return `${start}${warehouse}: ${pending.length} pending PO${pending.length > 1 ? 's' : ''}`;
}

function makeEmail(pending, today) {
  const rows = pending
    .slice()
    .sort((a, b) => new Date(a.expiry_date) - new Date(b.expiry_date))
    .map(po => {
      const color = po.status === 'Expiring soon' ? '#f9d3b4' : '#ffffff';
      return `<tr style="background:${color}"><td>${po.po_number}</td><td>${po.channel}</td>` +
        `<td>${po.pending_qty}</td><td>${daysBetween(today, po.expiry_date)}</td></tr>`;
    });
  return '<p>These POs are not invoiced yet. The ones on top expire first.</p>' +
    '<table border="1" cellpadding="6" style="border-collapse:collapse">' +
    '<tr><th>PO number</th><th>Channel</th><th>Pending qty</th><th>Days left</th></tr>' +
    rows.join('') + '</table>';
}

// ---------- sheet helpers ----------

/** Returns the sheet as a list of objects, using the header row as keys. */
function readTable(sheet) {
  const [header, ...rows] = sheet.getDataRange().getValues();
  return rows
    .filter(row => row[0] !== '')
    .map(row => Object.fromEntries(header.map((name, i) => [name, row[i]])));
}

function writeStatus(sheet, pos) {
  if (pos.length === 0) return;
  const header = sheet.getDataRange().getValues()[0];
  const column = header.indexOf('status') + 1;
  sheet.getRange(2, column, pos.length, 1).setValues(pos.map(po => [po.status]));
}

function alreadySentToday(ss, warehouse, today) {
  return readTable(ss.getSheetByName('Log')).some(row =>
    row.warehouse === warehouse && daysBetween(today, row.date) === 0);
}

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function daysBetween(from, to) {
  return Math.round((startOfDay(to) - startOfDay(from)) / 86400000);
}
