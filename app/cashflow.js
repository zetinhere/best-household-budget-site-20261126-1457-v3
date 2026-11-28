// Payday Map — the cash-flow engine.
// Every figure on the site is computed here from data.js plus the household's
// own changes (paid toggles, added spending, goal top-ups, what-ifs), so the
// numbers on every page always agree with each other.

const CASH = {};

CASH.fmt = function (cents) {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(Math.round(cents));
  return sign + '$' + Math.floor(abs / 100).toLocaleString('en-US') + '.' + String(abs % 100).padStart(2, '0');
};

CASH.fmtSigned = function (cents) {
  return (cents < 0 ? '−' : '+') + CASH.fmt(Math.abs(cents)).slice(0);
};

// --- household changes, kept in localStorage under one key ----------------
// shape: { paid: {billId: true/false}, extraTx: [{day, category, merchant, amountCents}],
//          goalTopups: {goalId: cents}, whatifs: {whatifId: true/false} }
CASH.storeKey = 'paydaymap-v3';
CASH.loadChanges = function () {
  try {
    const raw = localStorage.getItem(CASH.storeKey);
    if (!raw) return { paid: {}, extraTx: [], goalTopups: {}, whatifs: {} };
    const parsed = JSON.parse(raw);
    return {
      paid: parsed.paid || {},
      extraTx: Array.isArray(parsed.extraTx) ? parsed.extraTx : [],
      goalTopups: parsed.goalTopups || {},
      whatifs: parsed.whatifs || {},
    };
  } catch (e) { return { paid: {}, extraTx: [], goalTopups: {}, whatifs: {} }; }
};
CASH.saveChanges = function (changes) {
  try { localStorage.setItem(CASH.storeKey, JSON.stringify(changes)); } catch (e) { /* private mode: keep it in memory only */ }
};

// A bill counts as paid when its due day is on or before "today", unless the
// household flipped its toggle.
CASH.billPaid = function (bill, changes) {
  if (bill.id in changes.paid) return !!changes.paid[bill.id];
  return bill.day <= PM.HOUSEHOLD.today;
};

CASH.allTransactions = function (changes) {
  return PM.TRANSACTIONS.concat(changes.extraTx);
};

CASH.spentByCategory = function (changes) {
  const out = {};
  PM.BUDGETS.forEach(function (b) { out[b.id] = 0; });
  CASH.allTransactions(changes).forEach(function (t) {
    if (out[t.category] !== undefined) out[t.category] += t.amountCents;
  });
  return out;
};

CASH.totalSpent = function (changes) {
  return CASH.allTransactions(changes).reduce(function (s, t) { return s + t.amountCents; }, 0);
};

CASH.totalIncome = function () {
  return PM.INCOME.reduce(function (s, i) { return s + i.amountCents; }, 0);
};

CASH.totalBills = function () {
  return PM.BILLS.reduce(function (s, b) { return s + b.amountCents; }, 0);
};

CASH.billsPaidTotal = function (changes) {
  return PM.BILLS.reduce(function (s, b) { return s + (CASH.billPaid(b, changes) ? b.amountCents : 0); }, 0);
};

CASH.billsLeftTotal = function (changes) {
  return CASH.totalBills() - CASH.billsPaidTotal(changes);
};

CASH.totalSavingsMoves = function () {
  return PM.SAVINGS_MOVES.reduce(function (s, m) { return s + m.amountCents; }, 0);
};

CASH.balanceNow = function (changes) {
  // Opening balance + all income received so far − bills paid − spending so far
  // − savings moved. Income lands on its day; spending counts through today.
  let balance = PM.HOUSEHOLD.openingBalanceCents;
  PM.INCOME.forEach(function (i) { if (i.day <= PM.HOUSEHOLD.today) balance += i.amountCents; });
  PM.BILLS.forEach(function (b) { if (CASH.billPaid(b, changes)) balance -= b.amountCents; });
  CASH.allTransactions(changes).forEach(function (t) { if (t.day <= PM.HOUSEHOLD.today) balance -= t.amountCents; });
  PM.SAVINGS_MOVES.forEach(function (m) { if (m.day <= PM.HOUSEHOLD.today) balance -= m.amountCents; });
  return balance;
};

CASH.remainingBudget = function (changes) {
  const spent = CASH.spentByCategory(changes);
  let left = 0;
  PM.BUDGETS.forEach(function (b) { left += Math.max(0, b.budgetCents - spent[b.id]); });
  return left;
};

CASH.daysLeft = function () {
  return PM.HOUSEHOLD.daysInMonth - PM.HOUSEHOLD.today;
};

CASH.safeToSpendToday = function (changes) {
  // The remaining budget covers today plus every day left in the month.
  const days = CASH.daysLeft() + 1;
  return Math.floor(CASH.remainingBudget(changes) / days);
};

// How much one what-if is worth right now. "Cook at home" saves whatever is
// left in the dining budget, so it shrinks as the household eats out.
CASH.whatifSaveCents = function (w, changes) {
  if (w.id === 'cook') {
    const spent = CASH.spentByCategory(changes);
    const dining = PM.BUDGETS.find(function (b) { return b.id === 'dining'; });
    return Math.max(0, dining.budgetCents - spent.dining);
  }
  return w.saveCents;
};

CASH.whatifDelta = function (changes) {
  let spendLess = 0, earnMore = 0, moveOut = 0;
  PM.WHATIFS.forEach(function (w) {
    if (!changes.whatifs[w.id]) return;
    const amount = CASH.whatifSaveCents(w, changes);
    if (w.kind === 'save') spendLess += amount;
    else if (w.kind === 'earn') earnMore += amount;
    else if (w.kind === 'move') moveOut += amount;
  });
  return { spendLess: spendLess, earnMore: earnMore, moveOut: moveOut };
};

// Day-by-day closing balance for the whole month. Days after today are a
// forecast: the remaining variable budget is spent evenly, unpaid bills land
// on their due day, and the what-if choices apply.
CASH.dailyBalances = function (changes) {
  const wi = CASH.whatifDelta(changes);
  const remaining = CASH.remainingBudget(changes);
  // The forecast spends the remaining budget evenly over today and the days
  // left after it, so the curve's slope matches the safe-to-spend figure.
  const forecastDays = CASH.daysLeft() + 1;
  const perDay = Math.floor(Math.max(0, remaining - wi.spendLess) / forecastDays);
  const out = [];
  let balance = PM.HOUSEHOLD.openingBalanceCents;
  for (let day = 1; day <= PM.HOUSEHOLD.daysInMonth; day++) {
    PM.INCOME.forEach(function (i) { if (i.day === day) balance += i.amountCents; });
    if (day === 29 && changes.whatifs.shift) balance += 18000;
    PM.BILLS.forEach(function (b) {
      // A bill leaves on its due day if it is paid at all; a bill flipped to
      // unpaid never leaves.
      if (b.day === day && CASH.billPaid(b, changes)) balance -= b.amountCents;
    });
    PM.SAVINGS_MOVES.forEach(function (m) { if (m.day === day) balance -= m.amountCents; });
    CASH.allTransactions(changes).forEach(function (t) { if (t.day === day) balance -= t.amountCents; });
    if (day >= PM.HOUSEHOLD.today) {
      balance -= perDay;
      if (day === PM.HOUSEHOLD.daysInMonth) {
        // Last day takes the remainder so the forecast ends exactly on plan.
        balance -= Math.max(0, remaining - wi.spendLess) - perDay * forecastDays;
      }
    }
    if (day === PM.HOUSEHOLD.today && changes.whatifs.gift) balance -= 10000;
    out.push({ day: day, balance: balance, actual: day < PM.HOUSEHOLD.today });
  }
  return out;
};

CASH.monthEndProjection = function (changes) {
  const days = CASH.dailyBalances(changes);
  return days[days.length - 1].balance;
};

CASH.lowestBalance = function (changes) {
  const days = CASH.dailyBalances(changes);
  let low = days[0];
  days.forEach(function (d) { if (d.balance < low.balance) low = d; });
  return low;
};

// Events on one calendar day, for the calendar detail panel.
CASH.dayEvents = function (day, changes) {
  const events = [];
  PM.INCOME.forEach(function (i) { if (i.day === day) events.push({ kind: 'income', label: i.label, amountCents: i.amountCents }); });
  PM.BILLS.forEach(function (b) {
    if (b.day === day) events.push({ kind: 'bill', label: b.payee, amountCents: -b.amountCents, paid: CASH.billPaid(b, changes), id: b.id });
  });
  PM.SAVINGS_MOVES.forEach(function (m) { if (m.day === day) events.push({ kind: 'save', label: m.label, amountCents: -m.amountCents }); });
  CASH.allTransactions(changes).forEach(function (t) {
    if (t.day === day) events.push({ kind: 'spend', label: t.merchant, amountCents: -t.amountCents, category: t.category });
  });
  if (day === 29 && changes.whatifs.shift) events.push({ kind: 'income', label: 'Luis — Saturday overtime shift', amountCents: 18000 });
  return events;
};

CASH.goalSaved = function (goal, changes) {
  return goal.savedCents + (changes.goalTopups[goal.id] || 0);
};

CASH.weekdayName = function (day) {
  // 1 November 2026 is a Sunday.
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][(day - 1) % 7];
};

CASH.dayLabel = function (day) {
  return CASH.weekdayName(day) + ' ' + day + ' Nov';
};
