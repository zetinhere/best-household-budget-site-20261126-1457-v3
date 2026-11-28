// Payday Map — router and wiring. Hash routes only, no network, no build:
// #/ (today) · #/calendar · #/bills · #/flow · #/spending · #/goals · #/guide

(function () {
  const viewEl = document.getElementById('view');
  const navLinks = Array.prototype.slice.call(document.querySelectorAll('[data-nav]'));
  let changes = CASH.loadChanges();
  let spendingFilter = 'all';
  let selectedDay = PM.HOUSEHOLD.today;

  function route() {
    const hash = location.hash || '#/';
    const parts = hash.replace(/^#\//, '').split('/');
    const name = parts[0] || '';
    navLinks.forEach(function (a) {
      const on = a.getAttribute('href') === '#/' + name || (name === '' && a.getAttribute('href') === '#/');
      a.classList.toggle('nav-on', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    let html;
    if (name === 'calendar') html = VIEWS.calendar(changes, selectedDay);
    else if (name === 'bills') html = VIEWS.bills(changes);
    else if (name === 'flow') html = VIEWS.flow(changes);
    else if (name === 'spending') html = VIEWS.spending(changes, spendingFilter);
    else if (name === 'goals') html = VIEWS.goals(changes);
    else if (name === 'guide') html = VIEWS.guide();
    else html = VIEWS.today(changes);
    viewEl.innerHTML = html;
    const headerSafe = document.getElementById('header-safe');
    if (headerSafe) headerSafe.textContent = CASH.fmt(CASH.safeToSpendToday(changes));
    window.scrollTo(0, 0);
  }

  function rerender() {
    CASH.saveChanges(changes);
    route();
  }

  document.addEventListener('click', function (ev) {
    const t = ev.target.closest('[data-action]');
    if (!t) return;
    const action = t.getAttribute('data-action');
    if (action === 'pick-day') {
      selectedDay = Number(t.getAttribute('data-day'));
      route();
      const detail = document.querySelector('.day-detail');
      if (detail) detail.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (action === 'toggle-bill') {
      const id = t.getAttribute('data-bill');
      const bill = PM.BILLS.find(function (b) { return b.id === id; });
      changes.paid[id] = !CASH.billPaid(bill, changes);
      rerender();
    } else if (action === 'toggle-whatif') {
      // checkboxes fire change, not click, for keyboard users — handled below.
    } else if (action === 'filter-spending') {
      spendingFilter = t.getAttribute('data-filter');
      route();
    } else if (action === 'topup-goal') {
      const id = t.getAttribute('data-goal');
      const amt = Number(t.getAttribute('data-amount'));
      changes.goalTopups[id] = (changes.goalTopups[id] || 0) + amt;
      rerender();
    }
  });

  document.addEventListener('change', function (ev) {
    const t = ev.target.closest('[data-action="toggle-whatif"]');
    if (!t) return;
    changes.whatifs[t.getAttribute('data-whatif')] = t.checked;
    rerender();
  });

  document.addEventListener('submit', function (ev) {
    if (ev.target.id !== 'add-spend-form') return;
    ev.preventDefault();
    const form = ev.target;
    const day = Number(form.day.value);
    const category = form.category.value;
    const merchant = form.merchant.value.trim();
    const amount = Math.round(Number(form.amount.value) * 100);
    const note = document.getElementById('add-spend-note');
    if (!merchant || !(amount > 0)) {
      note.textContent = 'Fill in where you shopped and how much it was.';
      return;
    }
    changes.extraTx.push({ day: day, category: category, merchant: merchant, amountCents: amount });
    CASH.saveChanges(changes);
    spendingFilter = category;
    location.hash = '#/spending';
    route();
    const added = document.getElementById('add-spend-note');
    if (added) added.textContent = 'Added: ' + merchant + ' — ' + CASH.fmt(amount) + ' on ' + CASH.dayLabel(day) + '. The bars, the balance and the forecast have all moved.';
  });

  window.addEventListener('hashchange', route);
  route();
})();
