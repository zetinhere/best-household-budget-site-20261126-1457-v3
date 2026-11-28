// Payday Map — the Alvarez household, November 2026.
// All figures are the household's real November plan. Money is kept in
// integer cents everywhere so the sums on the site always add up exactly.

const PM = {};

PM.HOUSEHOLD = {
  name: 'The Alvarez household',
  members: 'Maya & Luis Alvarez, with Sofia (8) and Mateo (5)',
  month: 'November 2026',
  today: 28, // Saturday 28 November 2026 — "today" on the site
  daysInMonth: 30,
  openingBalanceCents: 124000, // balance at the start of 1 November
};

PM.INCOME = [
  { day: 1,  label: 'Maya — salary',         amountCents: 240000 },
  { day: 7,  label: 'Luis — salary',         amountCents: 185000 },
  { day: 15, label: 'Maya — salary',         amountCents: 240000 },
  { day: 21, label: 'Luis — salary',         amountCents: 185000 },
];
// November income: $8,500.00

PM.BILLS = [
  { id: 'rent',      day: 1,  payee: 'Rent — Maple Court Apt 4B',   amountCents: 165000, autopay: true,  note: 'Due the 1st, every month' },
  { id: 'electric',  day: 5,  payee: 'City Electric',              amountCents: 14200,  autopay: true,  note: 'Usage was up — the heater ran all month' },
  { id: 'internet',  day: 8,  payee: 'Northline Internet 300',     amountCents: 7900,   autopay: true,  note: '' },
  { id: 'water',     day: 10, payee: 'City Water',                 amountCents: 6400,   autopay: false, note: '' },
  { id: 'car',       day: 12, payee: 'Car payment — Honda Civic',  amountCents: 38500,  autopay: true,  note: '11 payments left after this one' },
  { id: 'insurance', day: 14, payee: 'Car insurance',              amountCents: 16800,  autopay: true,  note: '' },
  { id: 'phones',    day: 16, payee: 'Phones — 2 lines',           amountCents: 11200,  autopay: true,  note: '' },
  { id: 'childcare', day: 18, payee: 'Little Owls after-school',   amountCents: 52000,  autopay: false, note: 'Sofia + Mateo, November' },
  { id: 'streaming', day: 20, payee: 'Stream bundle',              amountCents: 2400,   autopay: true,  note: '' },
  { id: 'gym',       day: 22, payee: 'Riverside Gym',              amountCents: 4500,   autopay: false, note: 'Luis only — Maya froze hers in October' },
  { id: 'card',      day: 25, payee: 'Credit card — minimum',      amountCents: 21000,  autopay: false, note: 'Paying more than the minimum in December' },
];
// November bills: $3,399.00 — every one of them falls on or before the 25th,
// so by today (28th) the month's fixed bills are all behind the household.

PM.SAVINGS_MOVES = [
  { day: 15, label: 'Auto-transfer to emergency fund', amountCents: 40000 },
];

PM.BUDGETS = [
  { id: 'groceries', label: 'Groceries',   budgetCents: 65000, note: 'Weekly shop, Saturday mornings' },
  { id: 'dining',    label: 'Dining out',  budgetCents: 18000, note: 'One takeaway a week, max' },
  { id: 'fuel',      label: 'Fuel',        budgetCents: 22000, note: 'Two cars, school run + commute' },
  { id: 'household', label: 'Household',   budgetCents: 14000, note: 'Pharmacy, cleaning, small fixes' },
  { id: 'kids',      label: 'Kids',        budgetCents: 16000, note: 'School, clothes, books' },
  { id: 'fun',       label: 'Fun',         budgetCents: 12000, note: 'Films, games, the odd treat' },
];
// November variable budgets: $1,470.00 in total.

PM.TRANSACTIONS = [
  { day: 2,  category: 'groceries', merchant: 'GreenMart',          amountCents: 8640 },
  { day: 3,  category: 'dining',    merchant: 'Taco truck',        amountCents: 2450 },
  { day: 4,  category: 'fuel',      merchant: 'Shell — Route 9',   amountCents: 3800 },
  { day: 5,  category: 'groceries', merchant: 'GreenMart',          amountCents: 7415 },
  { day: 6,  category: 'household', merchant: 'Pharmacy',          amountCents: 2290 },
  { day: 7,  category: 'kids',      merchant: 'School supplies',   amountCents: 2800 },
  { day: 8,  category: 'dining',    merchant: 'Pizza night',       amountCents: 3100 },
  { day: 9,  category: 'groceries', merchant: 'GreenMart',          amountCents: 9280 },
  { day: 10, category: 'fun',       merchant: 'Cinema — Saturday', amountCents: 2600 },
  { day: 11, category: 'fuel',      merchant: 'Shell — Route 9',   amountCents: 4150 },
  { day: 12, category: 'household', merchant: 'Hardware store',    amountCents: 3460 },
  { day: 13, category: 'groceries', merchant: 'GreenMart',          amountCents: 6850 },
  { day: 14, category: 'dining',    merchant: 'Burger place',      amountCents: 2875 },
  { day: 15, category: 'kids',      merchant: 'Winter shoes — Sofia', amountCents: 4650 },
  { day: 16, category: 'groceries', merchant: 'GreenMart',          amountCents: 8125 },
  { day: 17, category: 'fun',       merchant: 'Video game — Mateo', amountCents: 3499 },
  { day: 18, category: 'fuel',      merchant: 'Shell — Route 9',   amountCents: 3675 },
  { day: 19, category: 'household', merchant: 'Cleaning supplies', amountCents: 1875 },
  { day: 20, category: 'groceries', merchant: 'GreenMart',          amountCents: 7790 },
  { day: 21, category: 'dining',    merchant: 'Sushi — date night', amountCents: 4200 },
  { day: 22, category: 'kids',      merchant: 'Library book fair', amountCents: 1995 },
  { day: 23, category: 'household', merchant: 'Pharmacy',          amountCents: 2740 },
  { day: 24, category: 'groceries', merchant: 'GreenMart',          amountCents: 8930 },
  { day: 24, category: 'fun',       merchant: 'Arcade — rainy day', amountCents: 2250 },
  { day: 25, category: 'fuel',      merchant: 'Shell — Route 9',   amountCents: 4420 },
  { day: 26, category: 'dining',    merchant: 'Café — Thanksgiving', amountCents: 1840 },
  { day: 27, category: 'groceries', merchant: 'GreenMart',          amountCents: 5820 },
];
// 27 transactions, 2–27 November. Category sums (checked by the test run):
// groceries $628.50 of $650 · dining $144.65 of $180 · fuel $160.45 of $220
// household $103.65 of $140 · kids $94.45 of $160 · fun $83.49 of $120
// Variable spending so far: $1,215.19 of $1,470 — $254.81 left for 28–30 Nov.

PM.GOALS = [
  { id: 'emergency', name: 'Emergency fund',   targetCents: 600000, savedCents: 415000, note: 'Six months of rent is the dream; $6,000 is the first step.' },
  { id: 'holiday',   name: 'Summer holiday',   targetCents: 120000, savedCents: 64000,  note: 'A week by the sea, train there and back.' },
  { id: 'car',       name: 'Next car deposit', targetCents: 500000, savedCents: 127500, note: 'The Civic is on its last legs — start the deposit now.' },
];

PM.WHATIFS = [
  { id: 'cook',  label: 'Cook at home — skip dining out for the rest of the month', saveCents: 3535,  kind: 'save', note: 'Uses whatever is left in the dining budget.' },
  { id: 'bus',   label: 'Bus to work twice instead of driving',                     saveCents: 2500,  kind: 'save', note: 'Two fuel top-ups we would not need.' },
  { id: 'shift', label: 'Luis picks up a Saturday shift on the 29th',               saveCents: 18000, kind: 'earn', note: 'Overtime pay, lands 29 November.' },
  { id: 'gift',  label: 'Move $100 to the emergency fund today',                   saveCents: 10000, kind: 'move', note: 'Comes out of spending money, straight into savings.' },
];

// What December opens with — the first bills after this month ends.
PM.DECEMBER_LOOKAHEAD = [
  { day: 1, label: 'Rent — December', amountCents: 165000 },
  { day: 1, label: 'Maya — salary',   amountCents: 240000, income: true },
  { day: 5, label: 'City Electric',   amountCents: 14200 },
];

PM.METHOD_STEPS = [
  { n: '1', title: 'Put every dollar on a day', text: 'Paydays, bills and the weekly shop each get a date on the calendar. A budget with no date is a wish; a budget with a date is a plan.' },
  { n: '2', title: 'Watch the line, not the balance', text: 'The cash-flow line shows the balance on every day of the month. If the line never touches zero, the month works — whatever the balance says today.' },
  { n: '3', title: 'Ask one number each morning', text: 'Safe to spend today is the only number that matters before breakfast. Everything else — the bills, the goals, the month-end figure — is already handled by the map.' },
  { n: '4', title: 'Move money before you spend it', text: 'Savings leave on payday, automatically, before the month gets a chance to eat them. What is left is genuinely safe to spend.' },
];

PM.METHOD_RULES = [
  'Rent is paid on the 1st, before anything else goes out.',
  'A bill is only "paid" when the money has actually left the account.',
  'Groceries are shopped once a week, on Saturday, from a list.',
  'If a category runs out, money moves from Fun first — never from Rent.',
  'Every payday, $200 goes to the emergency fund before the weekend starts.',
  'The month-end figure is a forecast, not a promise — it moves when life does.',
];
