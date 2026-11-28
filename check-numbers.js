// Checks the Alvarez numbers in app/data.js + app/cashflow.js, in Node.
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const store = {};
const sandbox = {
  localStorage: {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = v; },
  },
  console,
};
vm.createContext(sandbox);
for (const f of ['data.js', 'cashflow.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'app', f), 'utf8'), sandbox, { filename: f });
}
const PM = vm.runInContext('PM', sandbox);
const CASH = vm.runInContext('CASH', sandbox);
const changes = { paid: {}, extraTx: [], goalTopups: {}, whatifs: {} };
const assert = (name, got, want) => {
  const ok = got === want;
  console.log((ok ? 'PASS' : 'FAIL') + ' ' + name + ': got ' + got + (ok ? '' : ' want ' + want));
  if (!ok) process.exitCode = 1;
};

assert('income total', CASH.totalIncome(), 850000);
assert('bills total', CASH.totalBills(), 339900);
assert('variable spent', CASH.totalSpent(changes), 121519);
assert('remaining budget', CASH.remainingBudget(changes), 25481);
assert('balance now', CASH.balanceNow(changes), 472581);
assert('safe to spend today', CASH.safeToSpendToday(changes), 8493);
assert('month-end projection', CASH.monthEndProjection(changes), 447100);
const low = CASH.lowestBalance(changes);
assert('lowest balance day', low.day, 6);
assert('lowest balance', low.balance, 160205);
const spent = CASH.spentByCategory(changes);
assert('groceries spent', spent.groceries, 62850);
assert('dining spent', spent.dining, 14465);
assert('fuel spent', spent.fuel, 16045);
assert('household spent', spent.household, 10365);
assert('kids spent', spent.kids, 9445);
assert('fun spent', spent.fun, 8349);
// every bill falls on or before today, so all are paid by default
assert('bills paid total', CASH.billsPaidTotal(changes), 339900);
assert('bills left total', CASH.billsLeftTotal(changes), 0);
// day-by-day never goes below zero
const days = CASH.dailyBalances(changes);
const min = Math.min(...days.map((d) => d.balance));
console.log('min daily balance: ' + CASH.fmt(min) + ' (day ' + days.find((d) => d.balance === min).day + ')');
console.log('closing balance day 30: ' + CASH.fmt(days[29].balance));
// weekday check: 1 Nov 2026 is a Sunday, 28 Nov is a Saturday
assert('1 Nov weekday', CASH.weekdayName(1), 'Sun');
assert('28 Nov weekday', CASH.weekdayName(28), 'Sat');
// what-if: all four on
const all = { paid: {}, extraTx: [], goalTopups: {}, whatifs: { cook: true, bus: true, shift: true, gift: true } };
console.log('month-end with all what-ifs: ' + CASH.fmt(CASH.monthEndProjection(all)) + ' (base ' + CASH.fmt(CASH.monthEndProjection(changes)) + ')');
// flipping the credit-card bill to unpaid raises the projection by $210
const unpaid = { paid: { card: false }, extraTx: [], goalTopups: {}, whatifs: {} };
assert('projection with card unpaid', CASH.monthEndProjection(unpaid), 447100 + 21000);
