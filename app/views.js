// Payday Map — the pages. Each view is a function of the household's changes
// (paid toggles, added spending, goal top-ups, what-ifs) returning HTML.

const VIEWS = {};

VIEWS.esc = function (s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
};

VIEWS.money = function (cents) { return CASH.fmt(cents); };

// A balance line chart as inline SVG. Actual days are a solid line, the
// forecast days (today onward) are dashed; paydays get a green dot, the
// lowest day an amber one.
VIEWS.flowChart = function (changes, width, height) {
  const days = CASH.dailyBalances(changes);
  const w = width || 880, h = height || 260, padL = 64, padR = 16, padT = 14, padB = 26;
  let min = Infinity, max = -Infinity;
  days.forEach(function (d) { if (d.balance < min) min = d.balance; if (d.balance > max) max = d.balance; });
  min = Math.min(min, 0); max = Math.max(max, 100000);
  const x = function (i) { return padL + (i / (days.length - 1)) * (w - padL - padR); };
  const y = function (v) { return padT + (1 - (v - min) / (max - min)) * (h - padT - padB); };
  const pts = days.map(function (d, i) { return x(i).toFixed(1) + ',' + y(d.balance).toFixed(1); });
  const actualPts = pts.slice(0, PM.HOUSEHOLD.today).join(' ');
  const projPts = pts.slice(PM.HOUSEHOLD.today - 1).join(' ');
  const low = CASH.lowestBalance(changes);
  const lowX = x(low.day - 1), lowY = y(low.balance);
  const gridVals = [0, 200000, 400000, 600000];
  let grid = '';
  gridVals.forEach(function (v) {
    if (v > max) return;
    grid += '<line x1="' + padL + '" y1="' + y(v) + '" x2="' + (w - padR) + '" y2="' + y(v) + '" class="gridline"/>' +
      '<text x="' + (padL - 8) + '" y="' + (y(v) + 4) + '" class="axis" text-anchor="end">' + CASH.fmt(v) + '</text>';
  });
  let dots = '';
  PM.INCOME.forEach(function (inc) {
    dots += '<circle cx="' + x(inc.day - 1) + '" cy="' + y(days[inc.day - 1].balance) + '" r="4.5" class="dot-income"><title>' + VIEWS.esc(inc.label) + ' ' + CASH.fmt(inc.amountCents) + '</title></circle>';
  });
  let labels = '';
  [1, 7, 14, 21, 28, 30].forEach(function (d) {
    labels += '<text x="' + x(d - 1) + '" y="' + (h - 8) + '" class="axis" text-anchor="middle">' + d + ' Nov</text>';
  });
  return '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Daily balance through November 2026" class="flowchart">' +
    grid +
    '<polyline points="' + actualPts + '" class="line-actual"/>' +
    '<polyline points="' + projPts + '" class="line-proj"/>' +
    dots +
    '<circle cx="' + lowX + '" cy="' + lowY + '" r="5" class="dot-low"><title>Lowest point: ' + CASH.fmt(low.balance) + ' on ' + CASH.dayLabel(low.day) + '</title></circle>' +
    '<text x="' + (lowX + 10) + '" y="' + (lowY - 10) + '" class="chart-note">Lowest: ' + CASH.fmt(low.balance) + ' · ' + CASH.dayLabel(low.day) + '</text>' +
    labels +
    '</svg>';
};

VIEWS.categoryBars = function (changes) {
  const spent = CASH.spentByCategory(changes);
  return PM.BUDGETS.map(function (b) {
    const s = spent[b.id];
    const pct = Math.min(100, Math.round((s / b.budgetCents) * 100));
    const left = b.budgetCents - s;
    const cls = pct >= 95 ? 'bar-hot' : pct >= 75 ? 'bar-warm' : 'bar-ok';
    return '<li class="cat-row"><div class="cat-head"><span>' + VIEWS.esc(b.label) + '</span>' +
      '<span><strong>' + CASH.fmt(s) + '</strong> of ' + CASH.fmt(b.budgetCents) + ' · ' + CASH.fmt(left) + ' left</span></div>' +
      '<div class="bar"><span class="' + cls + '" style="width:' + pct + '%"></span></div></li>';
  }).join('');
};

VIEWS.today = function (changes) {
  const safe = CASH.safeToSpendToday(changes);
  const balance = CASH.balanceNow(changes);
  const proj = CASH.monthEndProjection(changes);
  const low = CASH.lowestBalance(changes);
  const spent = CASH.spentByCategory(changes);
  const days = CASH.dailyBalances(changes);
  const nextBills = PM.BILLS.filter(function (b) { return !CASH.billPaid(b, changes); });
  const spentTotal = CASH.totalSpent(changes);
  return '' +
  '<section class="hero">' +
    '<p class="kicker">Saturday 28 November 2026 · Day 28 of 30</p>' +
    '<h1>Every dollar has a day.</h1>' +
    '<p class="lede">Payday Map lays the Alvarez household&rsquo;s whole November on one map: when money lands, when bills leave, and what is safe to spend today — before breakfast.</p>' +
  '</section>' +
  '<section class="stat-grid">' +
    '<div class="stat stat-hero"><p class="stat-label">Safe to spend today</p><p class="stat-big">' + CASH.fmt(safe) + '</p>' +
      '<p class="stat-note">' + CASH.fmt(CASH.remainingBudget(changes)) + ' left in the month&rsquo;s budgets, over today and the ' + CASH.daysLeft() + ' days left.</p></div>' +
    '<div class="stat"><p class="stat-label">Balance now</p><p class="stat-big">' + CASH.fmt(balance) + '</p>' +
      '<p class="stat-note">After $' + (CASH.totalIncome() / 100).toLocaleString('en-US') + ' in, $' + (CASH.totalBills() / 100).toLocaleString('en-US') + ' of bills and ' + CASH.fmt(spentTotal) + ' spent.</p></div>' +
    '<div class="stat"><p class="stat-label">Month ends at</p><p class="stat-big">' + CASH.fmt(proj) + '</p>' +
      '<p class="stat-note">Forecast for 30 November if the rest of the budgets get spent as planned.</p></div>' +
    '<div class="stat"><p class="stat-label">Lowest point</p><p class="stat-big">' + CASH.fmt(low.balance) + '</p>' +
      '<p class="stat-note">' + CASH.dayLabel(low.day) + ' — the line never came close to zero this month.</p></div>' +
  '</section>' +
  '<section class="panel"><div class="panel-head"><h2>The month so far</h2><a class="link" href="#/flow">Full cash-flow map &rarr;</a></div>' +
    VIEWS.flowChart(changes, 880, 190) +
    '<p class="fineprint">Solid line: money that has actually moved. Dashed line: the forecast for 28–30 November. Green dots are paydays.</p></section>' +
  '<div class="two-col">' +
  '<section class="panel"><h2>What&rsquo;s left in each pot</h2><ul class="cat-list">' + VIEWS.categoryBars(changes) + '</ul>' +
    '<p class="fineprint">Groceries are the tight one — $21.50 left for three days. Saturday&rsquo;s shop is a list-only shop.</p></section>' +
  '<section class="panel"><h2>Still to come</h2>' +
    (nextBills.length === 0
      ? '<p class="good-news">Every November bill is paid. Nothing fixed is due before the month ends.</p>'
      : '<ul class="plain-list">' + nextBills.map(function (b) { return '<li><strong>' + VIEWS.esc(b.payee) + '</strong> — ' + CASH.fmt(b.amountCents) + ' on ' + CASH.dayLabel(b.day) + '</li>'; }).join('') + '</ul>') +
    '<h3 class="subhead">December opens with</h3><ul class="plain-list">' +
    PM.DECEMBER_LOOKAHEAD.map(function (d) {
      return '<li>' + CASH.dayLabel(d.day).replace(' Nov', ' Dec') + ' — <strong>' + VIEWS.esc(d.label) + '</strong> ' + (d.income ? '+' : '−') + CASH.fmt(d.amountCents) + '</li>';
    }).join('') + '</ul>' +
    '<p class="fineprint">Rent lands on 1 December, the same day Maya is paid. The map already knows.</p>' +
    '<p><a class="link" href="#/calendar">See the whole month on the calendar &rarr;</a></p></section>' +
  '</div>';
};

VIEWS.calendar = function (changes, selectedDay) {
  const days = CASH.dailyBalances(changes);
  const firstWeekday = 0; // 1 November 2026 is a Sunday, so the grid starts clean.
  let cells = '';
  ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(function (d) { cells += '<div class="cal-head">' + d + '</div>'; });
  for (let i = 0; i < firstWeekday; i++) cells += '<div class="cal-cell empty"></div>';
  for (let d = 1; d <= PM.HOUSEHOLD.daysInMonth; d++) {
    const evs = CASH.dayEvents(d, changes);
    const inc = evs.filter(function (e) { return e.kind === 'income'; }).length;
    const bills = evs.filter(function (e) { return e.kind === 'bill'; }).length;
    const spends = evs.filter(function (e) { return e.kind === 'spend'; }).length;
    const bal = days[d - 1].balance;
    const isToday = d === PM.HOUSEHOLD.today;
    const isSel = d === selectedDay;
    const isPast = d < PM.HOUSEHOLD.today;
    cells += '<button type="button" class="cal-cell' + (isToday ? ' is-today' : '') + (isSel ? ' is-selected' : '') + (isPast ? ' is-past' : '') + '" data-action="pick-day" data-day="' + d + '" aria-label="' + CASH.dayLabel(d) + '">' +
      '<span class="cal-num">' + d + '</span>' +
      (inc ? '<span class="cal-mark mark-income" title="Payday">▲ pay</span>' : '') +
      (bills ? '<span class="cal-mark mark-bill" title="Bill due">● ' + bills + ' bill' + (bills > 1 ? 's' : '') + '</span>' : '') +
      (spends ? '<span class="cal-mark mark-spend">' + spends + ' spend' + (spends > 1 ? 's' : '') + '</span>' : '') +
      '<span class="cal-bal">' + CASH.fmt(bal) + '</span></button>';
  }
  let detail = '';
  if (selectedDay) {
    const evs = CASH.dayEvents(selectedDay, changes);
    const bal = days[selectedDay - 1].balance;
    detail = '<section class="panel day-detail"><h2>' + CASH.dayLabel(selectedDay) + (selectedDay === PM.HOUSEHOLD.today ? ' — today' : '') + '</h2>' +
      '<p>Closing balance: <strong>' + CASH.fmt(bal) + '</strong>' + (selectedDay >= PM.HOUSEHOLD.today ? ' <span class="tag">forecast</span>' : '') + '</p>' +
      (evs.length === 0 ? '<p class="fineprint">Nothing lands and nothing leaves on this day. A quiet day on the map.</p>'
        : '<ul class="plain-list">' + evs.map(function (e) {
          const sign = e.amountCents >= 0 ? '+' : '−';
          const cls = e.kind === 'income' ? 'ev-income' : e.kind === 'bill' ? 'ev-bill' : e.kind === 'save' ? 'ev-save' : 'ev-spend';
          const extra = e.kind === 'bill' ? (e.paid ? ' <span class="tag tag-paid">paid</span>' : ' <span class="tag tag-due">unpaid</span>') : '';
          return '<li class="' + cls + '"><span>' + VIEWS.esc(e.label) + '</span><strong>' + sign + CASH.fmt(Math.abs(e.amountCents)) + '</strong>' + extra + '</li>';
        }).join('') + '</ul>') +
      '</section>';
  }
  return '' +
  '<section class="hero hero-small"><p class="kicker">November 2026 · starts Sunday 1 November</p>' +
  '<h1>The month, on one page.</h1>' +
  '<p class="lede">Green ▲ is money landing, red ● is a bill leaving. Tap any day to see what moved — and what the balance was when the day closed.</p></section>' +
  '<section class="panel"><div class="calendar-grid" role="group" aria-label="November 2026 calendar">' + cells + '</div>' +
  '<p class="fineprint">Each cell shows the closing balance for that day. Days after today are a forecast — they move when the household spends.</p></section>' +
  detail;
};

VIEWS.bills = function (changes) {
  const paidTotal = CASH.billsPaidTotal(changes);
  const leftTotal = CASH.billsLeftTotal(changes);
  const rows = PM.BILLS.map(function (b) {
    const paid = CASH.billPaid(b, changes);
    return '<tr><td><strong>' + VIEWS.esc(b.payee) + '</strong>' + (b.note ? '<br><span class="fineprint">' + VIEWS.esc(b.note) + '</span>' : '') + '</td>' +
      '<td>' + CASH.dayLabel(b.day) + '</td>' +
      '<td class="num">' + CASH.fmt(b.amountCents) + '</td>' +
      '<td>' + (b.autopay ? '<span class="tag">autopay</span>' : '<span class="tag tag-manual">manual</span>') + '</td>' +
      '<td>' + (paid ? '<span class="tag tag-paid">Paid</span>' : '<span class="tag tag-due">Due</span>') + '</td>' +
      '<td><button type="button" class="btn btn-small" data-action="toggle-bill" data-bill="' + b.id + '">' + (paid ? 'Mark unpaid' : 'Mark paid') + '</button></td></tr>';
  }).join('');
  return '' +
  '<section class="hero hero-small"><p class="kicker">Fixed bills · November 2026</p>' +
  '<h1>Eleven bills. One list. No surprises.</h1>' +
  '<p class="lede">Every fixed bill the household owes this month, its day, and whether the money has actually left. Flip a bill&rsquo;s status and the whole map — the balance, the forecast, the month-end figure — moves with it.</p></section>' +
  '<section class="stat-grid stat-grid-3">' +
    '<div class="stat"><p class="stat-label">Bills this month</p><p class="stat-big">' + CASH.fmt(CASH.totalBills()) + '</p><p class="stat-note">' + PM.BILLS.length + ' fixed bills, $' + (CASH.totalBills() / 100).toLocaleString('en-US') + ' in total.</p></div>' +
    '<div class="stat"><p class="stat-label">Paid so far</p><p class="stat-big">' + CASH.fmt(paidTotal) + '</p><p class="stat-note">' + PM.BILLS.filter(function (b) { return CASH.billPaid(b, changes); }).length + ' of ' + PM.BILLS.length + ' bills have left the account.</p></div>' +
    '<div class="stat"><p class="stat-label">Still to pay</p><p class="stat-big">' + CASH.fmt(leftTotal) + '</p><p class="stat-note">' + (leftTotal === 0 ? 'Nothing. The fixed month is done — only the daily spending is left.' : 'Due before the month ends.') + '</p></div>' +
  '</section>' +
  '<section class="panel"><div class="table-wrap"><table class="bills-table"><thead><tr><th>Bill</th><th>Due</th><th class="num">Amount</th><th>How</th><th>Status</th><th><span class="visually-hidden">Change</span></th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
  '<p class="fineprint">Rent is the big one — $1,650 on the 1st, the same day Maya is paid, so the month never starts in the red. Childcare is the second biggest at $520. Together the two are more than half of all fixed bills.</p></section>';
};

VIEWS.flow = function (changes) {
  const low = CASH.lowestBalance(changes);
  const proj = CASH.monthEndProjection(changes);
  const wi = CASH.whatifDelta(changes);
  const base = (function () {
    const plain = { paid: changes.paid, extraTx: changes.extraTx, goalTopups: changes.goalTopups, whatifs: {} };
    return CASH.monthEndProjection(plain);
  })();
  const checks = PM.WHATIFS.map(function (w) {
    const on = !!changes.whatifs[w.id];
    const verb = w.kind === 'earn' ? 'adds' : w.kind === 'move' ? 'moves' : 'saves';
    return '<label class="whatif"><input type="checkbox" data-action="toggle-whatif" data-whatif="' + w.id + '"' + (on ? ' checked' : '') + '> ' +
      '<span><strong>' + VIEWS.esc(w.label) + '</strong> — ' + verb + ' ' + CASH.fmt(CASH.whatifSaveCents(w, changes)) + '. <span class="fineprint">' + VIEWS.esc(w.note) + '</span></span></label>';
  }).join('');
  const allFour = CASH.monthEndProjection({ paid: changes.paid, extraTx: changes.extraTx, goalTopups: changes.goalTopups, whatifs: { cook: true, bus: true, shift: true, gift: true } });
  return '' +
  '<section class="hero hero-small"><p class="kicker">Cash flow · November 2026</p>' +
  '<h1>Watch the line, not the balance.</h1>' +
  '<p class="lede">This is the household&rsquo;s balance at the close of every day in November. Paydays lift it, bills pull it down, and the dashed stretch is the forecast for the last three days. If the line never touches zero, the month works.</p></section>' +
  '<section class="panel">' + VIEWS.flowChart(changes, 880, 300) +
  '<div class="stat-grid stat-grid-3">' +
    '<div class="stat"><p class="stat-label">Lowest point</p><p class="stat-big">' + CASH.fmt(low.balance) + '</p><p class="stat-note">' + CASH.dayLabel(low.day) + ', after the electric bill and the week&rsquo;s shop landed together.</p></div>' +
    '<div class="stat"><p class="stat-label">Balance now</p><p class="stat-big">' + CASH.fmt(CASH.balanceNow(changes)) + '</p><p class="stat-note">Saturday 28 November, before today&rsquo;s spending.</p></div>' +
    '<div class="stat"><p class="stat-label">Month ends at</p><p class="stat-big">' + CASH.fmt(proj) + '</p><p class="stat-note">' + (proj >= base ? CASH.fmt(proj - base) + ' better than the plain forecast, thanks to the what-ifs below.' : 'On plan, if the rest of the budgets get spent.') + '</p></div>' +
  '</div></section>' +
  '<section class="panel"><h2>What if…?</h2>' +
  '<p>Try the levers. Each one redraws the line and the month-end figure above — the map answers back immediately.</p>' +
  '<div class="whatif-list">' + checks + '</div>' +
  '<p class="fineprint">All four together take the month from ' + CASH.fmt(base) + ' to ' + CASH.fmt(allFour) + ' — an extra ' + CASH.fmt(allFour - base) + ' kept or earned. The $100 to the emergency fund is not lost money: it is still the household&rsquo;s, just in a different pot.</p></section>';
};

VIEWS.spending = function (changes, filter) {
  const spent = CASH.spentByCategory(changes);
  const txs = CASH.allTransactions(changes).slice().sort(function (a, b) { return b.day - a.day || 0; });
  const shown = filter && filter !== 'all' ? txs.filter(function (t) { return t.category === filter; }) : txs;
  const chips = ['all'].concat(PM.BUDGETS.map(function (b) { return b.id; })).map(function (id) {
    const label = id === 'all' ? 'Everything' : PM.BUDGETS.find(function (b) { return b.id === id; }).label;
    const count = id === 'all' ? txs.length : txs.filter(function (t) { return t.category === id; }).length;
    return '<button type="button" class="chip' + ((filter || 'all') === id ? ' chip-on' : '') + '" data-action="filter-spending" data-filter="' + id + '">' + VIEWS.esc(label) + ' (' + count + ')</button>';
  }).join('');
  const rows = shown.map(function (t) {
    const cat = PM.BUDGETS.find(function (b) { return b.id === t.category; });
    return '<tr><td>' + CASH.dayLabel(t.day) + '</td><td><strong>' + VIEWS.esc(t.merchant) + '</strong></td><td>' + VIEWS.esc(cat ? cat.label : t.category) + '</td><td class="num">' + CASH.fmt(t.amountCents) + '</td></tr>';
  }).join('');
  const options = PM.BUDGETS.map(function (b) { return '<option value="' + b.id + '">' + VIEWS.esc(b.label) + '</option>'; }).join('');
  return '' +
  '<section class="hero hero-small"><p class="kicker">Variable spending · 2–27 November</p>' +
  '<h1>Where the flexible money went.</h1>' +
  '<p class="lede">Rent and bills are fixed. This is the money the household actually chooses how to spend — ' + CASH.fmt(CASH.totalSpent(changes)) + ' across ' + txs.length + ' purchases so far, against $1,470 of budgets.</p></section>' +
  '<section class="panel"><h2>Budgets against spending</h2><ul class="cat-list">' + VIEWS.categoryBars(changes) + '</ul></section>' +
  '<section class="panel"><h2>Spending log</h2><div class="chip-row">' + chips + '</div>' +
  '<div class="table-wrap"><table><thead><tr><th>Day</th><th>Where</th><th>Category</th><th class="num">Amount</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
  (shown.length === 0 ? '<p class="fineprint">Nothing in this category yet.</p>' : '') + '</section>' +
  '<section class="panel"><h2>Add a purchase</h2>' +
  '<p>Bought something today? Add it and every figure on the site — the category bar, the balance, the forecast — updates at once.</p>' +
  '<form id="add-spend-form" class="form-grid">' +
    '<label>Day<select name="day">' + [28, 29, 30].map(function (d) { return '<option value="' + d + '"' + (d === 28 ? ' selected' : '') + '>' + CASH.dayLabel(d) + '</option>'; }).join('') + '</select></label>' +
    '<label>Category<select name="category">' + options + '</select></label>' +
    '<label>Where<input name="merchant" type="text" required maxlength="60" placeholder="e.g. GreenMart"></label>' +
    '<label>Amount ($)<input name="amount" type="number" min="0.01" step="0.01" required placeholder="0.00"></label>' +
    '<button type="submit" class="btn">Add purchase</button>' +
  '</form><p class="fineprint" id="add-spend-note">Purchases are saved in this browser only.</p></section>';
};

VIEWS.goals = function (changes) {
  const cards = PM.GOALS.map(function (g) {
    const saved = CASH.goalSaved(g, changes);
    const pct = Math.min(100, Math.round((saved / g.targetCents) * 100));
    const left = g.targetCents - saved;
    return '<article class="goal-card"><h2>' + VIEWS.esc(g.name) + '</h2>' +
      '<p class="goal-figures"><strong>' + CASH.fmt(saved) + '</strong> of ' + CASH.fmt(g.targetCents) + ' · ' + pct + '%</p>' +
      '<div class="bar bar-big"><span class="bar-ok" style="width:' + pct + '%"></span></div>' +
      '<p>' + VIEWS.esc(g.note) + '</p>' +
      '<p class="fineprint">' + CASH.fmt(left) + ' to go.' + (g.id === 'emergency' ? ' The $400 auto-transfer on the 15th is already in this figure.' : '') + '</p>' +
      '<div class="goal-actions"><span>Add:</span>' +
      [2500, 5000, 10000].map(function (amt) {
        return '<button type="button" class="btn btn-small" data-action="topup-goal" data-goal="' + g.id + '" data-amount="' + amt + '">' + CASH.fmt(amt) + '</button>';
      }).join('') + '</div></article>';
  }).join('');
  const totalSaved = PM.GOALS.reduce(function (s, g) { return s + CASH.goalSaved(g, changes); }, 0);
  const totalTarget = PM.GOALS.reduce(function (s, g) { return s + g.targetCents; }, 0);
  return '' +
  '<section class="hero hero-small"><p class="kicker">Savings goals</p>' +
  '<h1>Money with a job to do.</h1>' +
  '<p class="lede">Three goals, ' + CASH.fmt(totalSaved) + ' saved toward ' + CASH.fmt(totalTarget) + ' in total. Savings leave on payday, before the month gets a chance to eat them — and anything added here comes straight off the spendable balance.</p></section>' +
  '<div class="goal-grid">' + cards + '</div>' +
  '<section class="panel"><h2>How the goals get fed</h2>' +
  '<p>Every payday, $200 moves to the emergency fund automatically — $400 in November, on the 1st and the 15th. The holiday and car goals get whatever is left at month end: this month&rsquo;s forecast leaves ' + CASH.fmt(CASH.monthEndProjection(changes) - 400000) + ' above the $4,000 the household keeps as its floor, and the plan is to split it between the two.</p></section>';
};

VIEWS.guide = function () {
  const steps = PM.METHOD_STEPS.map(function (s) {
    return '<li class="step"><span class="step-num">' + s.n + '</span><div><h2>' + VIEWS.esc(s.title) + '</h2><p>' + VIEWS.esc(s.text) + '</p></div></li>';
  }).join('');
  const rules = PM.METHOD_RULES.map(function (r) { return '<li>' + VIEWS.esc(r) + '</li>'; }).join('');
  return '' +
  '<section class="hero hero-small"><p class="kicker">How Payday Map works</p>' +
  '<h1>The map method, in four steps.</h1>' +
  '<p class="lede">No envelopes, no jars, no fifty categories to keep fed. One calendar, one line, one number each morning.</p></section>' +
  '<section class="panel"><ol class="steps">' + steps + '</ol></section>' +
  '<div class="two-col">' +
  '<section class="panel"><h2>The Alvarez rules</h2><ol class="rules">' + rules + '</ol></section>' +
  '<section class="panel"><h2>Why a map, not a list?</h2>' +
  '<p>A list of budgets tells you what you may spend. A map tells you <em>when</em> — and when is where household budgets actually fail. The rent lands the same day as the pay cheque; the electric bill lands the same week as the big shop; the childcare payment lands three days before the second payday. Put them on the same calendar and the collisions show themselves before they happen.</p>' +
  '<p>The November on this site is a real month for a real household: Maya and Luis Alvarez, Sofia (8) and Mateo (5). Income $8,500, fixed bills $3,399, flexible budgets $1,470, and a balance that never drops below $1,602.05. The map is the reason it never does.</p>' +
  '<p><a class="link" href="#/">Back to today&rsquo;s number &rarr;</a></p></section>' +
  '</div>';
};
