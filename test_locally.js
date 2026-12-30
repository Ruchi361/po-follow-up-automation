// Runs Code.gs on the sample data without Google Sheets. No email is sent.
// Usage: node test_locally.js
const fs = require('fs');
const vm = require('vm');

const RUN_DATE = '2025-09-16T09:00:00';

function load(name) {
  const lines = fs.readFileSync(`sample_data/${name}.csv`, 'utf8').trim().split('\n');
  return lines.map((line, i) => line.split(',').map(v =>
    i > 0 && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(v + 'T00:00:00') : v));
}

const data = Object.fromEntries(['POs', 'Invoices', 'Warehouses', 'Log'].map(n => [n, load(n)]));
const sheet = name => ({
  getDataRange: () => ({ getValues: () => data[name] }),
  getRange: (row, col) => ({ setValues: v => v.forEach((r, i) => { data[name][row - 1 + i][col - 1] = r[0]; }) }),
  appendRow: row => data[name].push(row),
});

const emails = [];
class FixedDate extends Date {
  constructor(...args) { args.length ? super(...args) : super(RUN_DATE); }
}
const context = vm.createContext({
  Date: FixedDate,
  SpreadsheetApp: { getActive: () => ({ getSheetByName: sheet }) },
  MailApp: { sendEmail: mail => emails.push(mail) },
});
vm.runInContext(fs.readFileSync('apps_script/Code.gs', 'utf8'), context);

context.runDailyFollowUp();
context.runDailyFollowUp(); // second run on the same day must not send again

data.POs.slice(1).forEach(r => console.log(r[0], r[4].padEnd(6), r[7]));
console.log('\nEmails:', emails.length);
emails.forEach(e => console.log(`  ${e.to} | ${e.subject}`));
