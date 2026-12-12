/**
 * Fictional demonstration profile. Every name, employer, institution and amount here is
 * invented. Dates are generated relative to "today" so the demo never goes stale, and all
 * balances are derived from the same transactions the app shows (nothing is hardcoded twice).
 */
import { accountBalances, transactionEffect } from './balances';
import { addDays, addMonths, endOfMonth, ISODate, makeDate, parts, periodOf, periodRange, startOfMonth, weekday } from './dates';
import { DEFAULT_CATEGORIES, defaultPreferences, SCHEMA_VERSION } from './defaults';
import { forecast } from './forecast';
import { Minor, roundMinor } from './money';
import { snapshotFromForecast } from './reports';
import { occurrences, Schedule } from './schedule';
import { amortize } from './purchase';
import type {
  Account,
  Asset,
  BudgetPlan,
  Debt,
  FinanceData,
  IncomeSource,
  NetWorthSnapshot,
  PurchaseSimulation,
  RecurringObligation,
  SavingsGoal,
  Scenario,
  Transaction,
} from './types';

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const usd = (dollars: number): Minor => Math.round(dollars * 100);

export const DEMO_PROFILE_LABEL = 'Demo profile · fictional data';

export function buildDemoData(today: ISODate): FinanceData {
  const rand = rng(20270314);
  const between = (lo: number, hi: number) => lo + (hi - lo) * rand();
  const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length)];

  const trackingStart = startOfMonth(addMonths(today, -5));
  const stamp = (d: ISODate, h = 12) => `${d}T${String(h).padStart(2, '0')}:00:00.000Z`;
  const created = stamp(trackingStart, 0);

  // ── Accounts (target balances today) ──────────────────────────────────────
  const targets: Record<string, Minor> = {
    acc_checking: usd(4850),
    acc_savings: usd(11850),
    acc_cash: usd(140),
    acc_wallet: usd(85),
    acc_card: usd(-1840),
    acc_brokerage: usd(18400),
    acc_retirement: usd(42600),
  };
  const acct = (id: string, name: string, type: Account['type'], extra: Partial<Account> = {}): Account => ({
    id,
    name,
    type,
    currency: 'USD',
    openingBalance: 0,
    openingDate: trackingStart,
    openingSetAt: created,
    includeInLiquid: ['checking', 'savings', 'cash', 'wallet'].includes(type),
    includeInNetWorth: true,
    earmarked: false,
    createdAt: created,
    updatedAt: created,
    ...extra,
  });
  const accounts: Account[] = [
    acct('acc_checking', 'Everyday Checking', 'checking', { institution: 'Sample Bank', color: '#B4A7FA' }),
    acct('acc_savings', 'High-Yield Savings', 'savings', { institution: 'Sample Bank', color: '#81D8D0' }),
    acct('acc_cash', 'Cash', 'cash', { color: '#9299A8' }),
    acct('acc_wallet', 'Digital Wallet', 'wallet', { color: '#7DA6FF' }),
    acct('acc_card', 'Rewards Card', 'credit_card', { institution: 'Sample Bank', creditLimit: usd(8000), color: '#FBBF24' }),
    acct('acc_brokerage', 'Brokerage', 'investment', { institution: 'Sample Brokerage', color: '#4ADE80' }),
    acct('acc_retirement', 'Retirement 401(k)', 'investment', { institution: 'Sample Retirement Plan', color: '#5EEAD4', notes: 'Employer plan. Not available for everyday spending.' }),
  ];

  // ── Income ───────────────────────────────────────────────────────────────
  let firstFriday = trackingStart;
  while (weekday(firstFriday) !== 5) firstFriday = addDays(firstFriday, 1);
  const nextMarch = (() => {
    const { y, m, d } = parts(today);
    return makeDate(m > 3 || (m === 3 && d >= 15) ? y + 1 : y, 3, 15);
  })();
  const income = (id: string, name: string, type: IncomeSource['type'], amount: Minor, schedule: Schedule, certainty: IncomeSource['certainty'], extra: Partial<IncomeSource> = {}): IncomeSource => ({
    id,
    name,
    type,
    amount,
    accountId: 'acc_checking',
    schedule,
    certainty,
    active: true,
    changes: [],
    createdAt: created,
    updatedAt: created,
    ...extra,
  });
  const incomes: IncomeSource[] = [
    income('inc_salary', 'Salary · Brightline Studio', 'salary', usd(2450), { frequency: 'biweekly', start: firstFriday }, 'confirmed', {
      notes: 'Net pay after tax and retirement contributions.',
      changes: [{ effectiveDate: addMonths(startOfMonth(today), 4), amount: usd(2560) }],
    }),
    income('inc_freelance', 'Freelance design', 'freelance', usd(650), { frequency: 'monthly', start: makeDate(parts(trackingStart).y, parts(trackingStart).m, 20) }, 'expected', { notes: 'Varies month to month.' }),
    income('inc_bonus', 'Annual bonus', 'bonus', usd(3000), { frequency: 'annually', start: nextMarch }, 'uncertain', { notes: 'Discretionary; not guaranteed.' }),
  ];

  // ── Recurring obligations ────────────────────────────────────────────────
  const monthly = (day: number): Schedule => ({ frequency: 'monthly', start: makeDate(parts(trackingStart).y, parts(trackingStart).m, day) });
  const annualAt = (d: ISODate): Schedule => ({ frequency: 'annually', start: d });
  const ob = (id: string, name: string, kind: RecurringObligation['kind'], amount: Minor, categoryId: string, schedule: Schedule, essential: boolean, accountId = 'acc_checking', extra: Partial<RecurringObligation> = {}): RecurringObligation => ({
    id,
    name,
    kind,
    amount,
    categoryId,
    accountId,
    schedule,
    essential,
    variable: false,
    active: true,
    createdAt: created,
    updatedAt: created,
    ...extra,
  });
  const carInsuranceDate = addMonths(startOfMonth(today), 2); // 1st of the month after next
  const obligations: RecurringObligation[] = [
    ob('ob_rent', 'Rent', 'bill', usd(1850), 'housing', monthly(1), true),
    ob('ob_power', 'Electricity', 'bill', usd(96), 'utilities', monthly(18), true, 'acc_checking', { variable: true }),
    ob('ob_internet', 'Home internet', 'bill', usd(65), 'utilities', monthly(12), true),
    ob('ob_phone', 'Phone plan', 'bill', usd(45), 'utilities', monthly(22), true, 'acc_card'),
    ob('ob_renters', 'Renters insurance', 'bill', usd(18), 'insurance', monthly(5), true),
    ob('ob_car_ins', 'Car insurance (annual)', 'bill', usd(1140), 'insurance', annualAt(carInsuranceDate), true),
    ob('ob_registration', 'Vehicle registration', 'bill', usd(210), 'transportation', annualAt(addDays(today, 140)), true),
    ob('ob_gym', 'Gym membership', 'subscription', usd(49), 'entertainment', monthly(3), false),
    ob('ob_stream', 'Streaming service', 'subscription', usd(15.49), 'subscriptions', monthly(8), false, 'acc_card'),
    ob('ob_music', 'Music streaming', 'subscription', usd(10.99), 'subscriptions', monthly(14), false, 'acc_card'),
    ob('ob_cloud', 'Cloud storage', 'subscription', usd(2.99), 'subscriptions', monthly(3), false, 'acc_card'),
    ob('ob_news', 'News subscription', 'subscription', usd(8), 'subscriptions', monthly(25), false, 'acc_card'),
    ob('ob_video2', 'Second video service', 'subscription', usd(7.99), 'subscriptions', monthly(27), false, 'acc_card'),
    ob('ob_software', 'Design software (annual)', 'subscription', usd(119), 'subscriptions', annualAt(addDays(today, 100)), false, 'acc_card'),
  ];

  // ── Debts ────────────────────────────────────────────────────────────────
  const debt = (id: string, name: string, type: Debt['type'], extra: Partial<Debt>): Debt => ({
    id,
    name,
    type,
    principal: 0,
    balanceAsOf: today,
    interestModel: 'amortizing',
    paymentAmount: 0,
    schedule: monthly(1),
    paymentAccountId: 'acc_checking',
    createdAt: created,
    updatedAt: created,
    ...extra,
  });
  const debts: Debt[] = [
    debt('debt_card', 'Rewards Card', 'credit_card', { linkedAccountId: 'acc_card', apr: 24.99, paymentAmount: usd(650), schedule: monthly(15), creditLimit: usd(8000), notes: 'Paying a fixed amount each month; interest applies to the carried balance.' }),
    debt('debt_auto', 'Auto loan', 'vehicle_loan', { originalAmount: usd(18000), principal: usd(9620), apr: 6.4, paymentAmount: usd(395), schedule: monthly(5) }),
    debt('debt_student', 'Student loan', 'student_loan', { originalAmount: usd(21000), principal: usd(14200), apr: 4.99, paymentAmount: usd(160), schedule: monthly(28) }),
    debt('debt_bnpl', 'Laptop installment plan', 'bnpl', { originalAmount: usd(900), principal: usd(337.5), interestModel: 'interest_free', apr: 0, paymentAmount: usd(112.5), schedule: monthly(9), remainingPayments: 3, notes: '8 interest-free payments of $112.50.' }),
  ];

  // ── Goals ────────────────────────────────────────────────────────────────
  const goal = (id: string, name: string, kind: SavingsGoal['kind'], target: Minor, allocated: Minor, accountId: string, contribution: Minor, extra: Partial<SavingsGoal> = {}): SavingsGoal => ({
    id,
    name,
    kind,
    target,
    allocated,
    allocatedAsOf: today,
    priority: 'medium',
    accountId,
    contribution: { amount: contribution, schedule: monthly(2), sourceAccountId: 'acc_checking' },
    isEmergencyFund: false,
    createdAt: created,
    updatedAt: created,
    ...extra,
  });
  const goals: SavingsGoal[] = [
    goal('goal_emergency', 'Emergency fund', 'emergency', usd(12300), usd(7800), 'acc_savings', usd(300), { isEmergencyFund: true, priority: 'high', icon: 'shield', notes: 'Target: three months of essential costs.' }),
    goal('goal_japan', 'Japan trip', 'vacation', usd(4500), usd(1350), 'acc_savings', usd(250), { targetDate: addMonths(today, 9), icon: 'map', priority: 'medium' }),
    goal('goal_car', 'Next car down payment', 'car', usd(8000), usd(2100), 'acc_savings', usd(200), { targetDate: addMonths(today, 31), icon: 'navigation', priority: 'low' }),
    goal('goal_home', 'Home deposit', 'home', usd(40000), usd(3500), 'acc_brokerage', usd(200), { icon: 'home', priority: 'medium', notes: 'Invested in the brokerage account; not part of spending cash.' }),
  ];

  // ── Historical transactions ──────────────────────────────────────────────
  const tx: Transaction[] = [];
  let n = 0;
  const add = (t: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt' | 'tags' | 'status'> & Partial<Pick<Transaction, 'tags' | 'status'>>) => {
    const s = stamp(t.date, 12 + (n % 8));
    tx.push({ tags: [], status: 'completed', ...t, id: `tx_demo_${String(++n).padStart(4, '0')}`, createdAt: s, updatedAt: s });
  };
  const histEnd = addDays(today, -1);

  for (const inc of incomes) {
    for (const d of occurrences(inc.schedule, trackingStart, histEnd)) {
      const amount = inc.id === 'inc_freelance' ? usd(Math.round(between(480, 820))) : inc.amount;
      add({ type: 'income', amount, date: d, accountId: inc.accountId, categoryId: 'income', description: inc.name, link: { kind: 'income', sourceId: inc.id, occurrenceDate: d } });
    }
  }
  for (const o of obligations) {
    for (const d of occurrences(o.schedule, trackingStart, histEnd)) {
      const amount = o.variable ? roundMinor(o.amount * between(0.82, 1.22)) : o.amount;
      add({ type: 'expense', amount, date: d, accountId: o.accountId, categoryId: o.categoryId, description: o.name, link: { kind: 'obligation', sourceId: o.id, occurrenceDate: d } });
    }
  }
  // Loan payments; principal and balanceAsOf end at the last payment before today.
  for (const d of debts) {
    const dates = occurrences(d.schedule, trackingStart, histEnd);
    if (d.linkedAccountId) {
      for (const date of dates) add({ type: 'debt_payment', amount: d.paymentAmount, date, accountId: 'acc_checking', toAccountId: d.linkedAccountId, categoryId: 'debt', description: `${d.name} payment`, debtId: d.id, link: { kind: 'debt', sourceId: d.id, occurrenceDate: date } });
      continue;
    }
    for (const date of dates) add({ type: 'debt_payment', amount: d.paymentAmount, date, accountId: d.paymentAccountId, categoryId: 'debt', description: `${d.name} payment`, debtId: d.id, link: { kind: 'debt', sourceId: d.id, occurrenceDate: date } });
    if (dates.length) d.balanceAsOf = dates[dates.length - 1];
  }
  // Goal contributions
  for (const g of goals) {
    const dates = occurrences(g.contribution!.schedule, trackingStart, histEnd);
    for (const date of dates)
      add({ type: g.accountId === 'acc_brokerage' ? 'investment_contribution' : 'savings_transfer', amount: g.contribution!.amount, date, accountId: 'acc_checking', toAccountId: g.accountId, description: `${g.name} contribution`, goalId: g.id, link: { kind: 'goal', sourceId: g.id, occurrenceDate: date } });
    if (dates.length) g.allocatedAsOf = dates[dates.length - 1];
  }
  // Everyday spending
  const groceries = ['Green Basket Market', 'Corner Grocer', 'Harvest Foods', 'Weekly market'];
  const dining = ['Lantern Café', 'Noodle Bar', 'Bistro 12', 'Taco Stand', 'Bakery'];
  const shops = ['Online order', 'Home goods store', 'Bookshop', 'Clothing store', 'Hardware store'];
  const fun = ['Cinema', 'Concert tickets', 'Museum', 'Game download', 'Bowling'];
  for (let d = trackingStart; d <= histEnd; d = addDays(d, 1)) {
    const wd = weekday(d);
    if (wd === 2 || wd === 6) add({ type: 'expense', amount: usd(Math.round(between(48, 118) * 100) / 100), date: d, accountId: rand() < 0.6 ? 'acc_checking' : 'acc_card', categoryId: 'groceries', description: pick(groceries) });
    if ((wd === 5 || wd === 0) && rand() < 0.85) add({ type: 'expense', amount: usd(Math.round(between(14, 58) * 100) / 100), date: d, accountId: rand() < 0.75 ? 'acc_card' : 'acc_wallet', categoryId: 'dining', description: pick(dining) });
    if (wd === 3) add({ type: 'expense', amount: usd(Math.round(between(38, 64) * 100) / 100), date: d, accountId: 'acc_checking', categoryId: 'transportation', description: 'Fuel' });
    if (rand() < 0.1) add({ type: 'expense', amount: usd(Math.round(between(18, 140) * 100) / 100), date: d, accountId: 'acc_card', categoryId: 'shopping', description: pick(shops) });
    if (rand() < 0.07) add({ type: 'expense', amount: usd(Math.round(between(12, 45) * 100) / 100), date: d, accountId: rand() < 0.5 ? 'acc_wallet' : 'acc_card', categoryId: 'entertainment', description: pick(fun) });
    if (rand() < 0.03) add({ type: 'expense', amount: usd(Math.round(between(15, 42) * 100) / 100), date: d, accountId: 'acc_checking', categoryId: 'healthcare', description: 'Pharmacy' });
    if (rand() < 0.06) add({ type: 'expense', amount: usd(Math.round(between(4, 9) * 100) / 100), date: d, accountId: 'acc_cash', categoryId: 'dining', description: 'Coffee' });
    if (wd === 6 && rand() < 0.9) add({ type: 'expense', amount: usd(Math.round(between(12, 26) * 100) / 100), date: d, accountId: 'acc_cash', categoryId: 'groceries', description: 'Farmers market' });
    if (parts(d).d === 7) add({ type: 'transfer', amount: usd(80), date: d, accountId: 'acc_checking', toAccountId: 'acc_cash', description: 'ATM withdrawal' });
    if (parts(d).d === 16) add({ type: 'transfer', amount: usd(60), date: d, accountId: 'acc_checking', toAccountId: 'acc_wallet', description: 'Wallet top-up' });
    if (d === endOfMonth(d)) {
      add({ type: 'adjustment', amount: usd(Math.round(between(-180, 420))), date: d, accountId: 'acc_brokerage', description: 'Market value update' });
      add({ type: 'adjustment', amount: usd(Math.round(between(-300, 700))), date: d, accountId: 'acc_retirement', description: 'Market value update' });
    }
  }
  // A refund and a one-off expense to show those types
  add({ type: 'refund', amount: usd(64.99), date: addDays(trackingStart, 47), accountId: 'acc_card', categoryId: 'shopping', description: 'Returned jacket', tags: ['return'] });
  add({ type: 'expense', amount: usd(240), date: addDays(trackingStart, 75), accountId: 'acc_checking', categoryId: 'healthcare', description: 'Dentist', tags: ['one-off'] });
  add({ type: 'expense', amount: usd(186.4), date: addDays(trackingStart, 110), accountId: 'acc_card', categoryId: 'family', description: 'Birthday gifts', tags: ['gifts'] });
  // Upcoming scheduled one-off transactions
  add({ type: 'expense', amount: usd(420), date: addDays(today, 18), accountId: 'acc_checking', categoryId: 'travel', description: 'Holiday train tickets', status: 'scheduled', tags: ['holidays'] });
  add({ type: 'expense', amount: usd(160), date: addDays(today, 33), accountId: 'acc_checking', categoryId: 'pets', description: 'Vet check-up', status: 'scheduled' });

  // ── Opening balances derived from targets ───────────────────────────────
  for (const a of accounts) {
    let effect = 0;
    for (const t of tx) if (t.status === 'completed' && (t.accountId === a.id || t.toAccountId === a.id)) effect += transactionEffect(t, a.id);
    a.openingBalance = targets[a.id] - effect;
  }

  // ── Assets ───────────────────────────────────────────────────────────────
  const valHistory = (end: Minor, monthlyGrowth: number): { date: ISODate; value: Minor }[] => {
    const out: { date: ISODate; value: Minor }[] = [];
    for (let i = 6; i >= 1; i--) out.push({ date: endOfMonth(addMonths(today, -i)), value: roundMinor(end / Math.pow(1 + monthlyGrowth, i)) });
    return out;
  };
  const asset = (id: string, name: string, type: Asset['type'], value: Minor, liquidity: Asset['liquidity'], extra: Partial<Asset> = {}): Asset => ({
    id,
    name,
    type,
    value,
    currency: 'USD',
    liquidity,
    valuationDate: addDays(today, -6),
    valuations: [],
    createdAt: created,
    updatedAt: created,
    ...extra,
  });
  const assets: Asset[] = [
    asset('asset_etf', 'Total market index ETF', 'etfs', usd(12900), 'liquid', { accountId: 'acc_brokerage', purchaseValue: usd(10400), valuations: valHistory(usd(12900), 0.008) }),
    asset('asset_bond', 'Bond index ETF', 'bonds', usd(5500), 'liquid', { accountId: 'acc_brokerage', purchaseValue: usd(5300), valuations: valHistory(usd(5500), 0.002) }),
    asset('asset_car', '2019 hatchback', 'vehicle', usd(9800), 'illiquid', { purchaseValue: usd(19500), acquisitionDate: addMonths(today, -38), valuations: valHistory(usd(9800), -0.009), notes: 'Estimated private-sale value.' }),
    asset('asset_crypto', 'Crypto holdings', 'crypto', usd(1250), 'restricted', { purchaseValue: usd(1500), valuations: valHistory(usd(1250), -0.01), notes: 'Volatile; valued manually.' }),
  ];

  // ── Budgets: an earlier plan and a revised plan (history is not rewritten) ─
  const startDay = 1;
  const p0 = periodOf(trackingStart, startDay);
  const p2 = periodOf(addMonths(today, -2), startDay);
  const budgets: BudgetPlan[] = [
    { id: 'budget_1', period: p0, overall: usd(4300), essential: usd(3200), discretionary: usd(1000), categories: { groceries: usd(780), dining: usd(260), transportation: usd(260), shopping: usd(200), entertainment: usd(150), subscriptions: usd(50) }, createdAt: created, updatedAt: created },
    { id: 'budget_2', period: p2, overall: usd(4400), essential: usd(3250), discretionary: usd(1050), categories: { groceries: usd(820), dining: usd(300), transportation: usd(260), shopping: usd(220), entertainment: usd(150), subscriptions: usd(50), healthcare: usd(80) }, createdAt: stamp(startOfMonth(addMonths(today, -2))), updatedAt: stamp(startOfMonth(addMonths(today, -2))) },
  ];

  // ── Preferences ──────────────────────────────────────────────────────────
  const prefs = {
    ...defaultPreferences(today),
    minReserve: usd(1500),
    everydayEssential: usd(1020),
    everydayDiscretionary: usd(560),
    horizon: '6m' as const,
    trackingStart,
    emergencyTarget: { mode: 'months' as const, months: 3, amount: usd(12300) },
    onboarded: true,
    setupComplete: true,
  };

  // ── Simulations (examples of each outcome) ───────────────────────────────
  const sim = (id: string, name: string, input: Partial<PurchaseSimulation['input']>, ageDays: number): PurchaseSimulation => ({
    id,
    name,
    input: {
      name,
      categoryId: 'shopping',
      price: null,
      date: today,
      method: 'upfront',
      accountId: 'acc_checking',
      installmentCount: 6,
      installmentFrequency: 'monthly',
      apr: null,
      ...input,
    },
    createdAt: stamp(addDays(today, -ageDays)),
    updatedAt: stamp(addDays(today, -ageDays)),
  });
  const simulations: PurchaseSimulation[] = [
    sim('sim_headphones', 'Noise-cancelling headphones', { price: usd(279), categoryId: 'shopping' }, 3),
    sim('sim_sofa', 'Sofa on interest-free installments', { price: usd(1200), method: 'installments', installmentCount: 6, categoryId: 'shopping' }, 9),
    sim('sim_laptop', 'New laptop', { price: usd(1899), date: addDays(today, 5), categoryId: 'education', extraCosts: usd(129) }, 6),
    sim('sim_trip', 'Summer city break', { price: usd(2600), date: addDays(today, 10), categoryId: 'travel' }, 12),
    sim('sim_car', 'Electric car (cash purchase)', { price: usd(27500), date: addMonths(today, 1), categoryId: 'transportation', recurringCost: { amount: usd(140), frequency: 'monthly', months: null } }, 20),
    sim('sim_car_fin', 'Electric car (financed)', { price: usd(27500), date: addMonths(today, 1), method: 'financed', upfront: usd(4000), installmentCount: 60, apr: 7.4, fees: usd(395), categoryId: 'transportation', recurringCost: { amount: usd(140), frequency: 'monthly', months: null } }, 20),
  ];

  // ── Scenarios ────────────────────────────────────────────────────────────
  const scn = (id: string, name: string, template: string, changes: Scenario['changes'], caseType: Scenario['caseType'] = 'base'): Scenario => ({ id, name, template, caseType, changes, horizonMonths: 12, createdAt: created, updatedAt: created });
  const scenarios: Scenario[] = [
    scn('scn_jobloss', 'Job loss for three months', 'lose_income', [{ id: 'c1', kind: 'income_change', target: 'primary', mode: 'stop', start: addDays(today, 7), end: addMonths(today, 3) }], 'conservative'),
    scn('scn_rent', 'Rent increase + surprise expense', 'custom', [
      { id: 'c2', kind: 'expense_change', target: 'housing', delta: usd(200), start: startOfMonth(addMonths(today, 2)) },
      { id: 'c3', kind: 'one_time_expense', name: 'Car repair', amount: usd(1500), date: addDays(today, 21) },
    ]),
    scn('scn_subs', 'Cancel three subscriptions', 'cancel_subs', [{ id: 'c4', kind: 'cancel_obligations', ids: ['ob_video2', 'ob_news', 'ob_stream'], start: today }]),
    scn('scn_payoff', 'Pay $3,000 extra on the auto loan', 'payoff_debt', [{ id: 'c5', kind: 'debt_extra', debtId: 'debt_auto', amount: usd(3000), date: addMonths(today, 1) }]),
  ];

  const data: FinanceData = {
    schemaVersion: SCHEMA_VERSION,
    workspace: 'demo',
    meta: { generatedOn: today, modified: false },
    prefs,
    accounts,
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    transactions: tx,
    incomes,
    obligations,
    debts,
    goals,
    assets,
    budgets,
    simulations,
    scenarios,
    forecastSnapshots: [],
    netWorthSnapshots: [],
    dismissedAlerts: [],
  };

  // ── Historical forecast snapshots (what the forecast looked like then) ───
  for (let i = 3; i >= 0; i--) {
    const { start } = periodRange(periodOf(addMonths(today, -i), startDay), startDay);
    if (start >= today) continue;
    const liquidAt = balanceOnDate(data, addDays(start, -1), ['acc_checking', 'acc_savings', 'acc_cash', 'acc_wallet']);
    const savingsGoals = goals.filter((g) => g.accountId === 'acc_savings');
    const contributedSince = tx.filter((t) => t.goalId && t.date >= start && savingsGoals.some((g) => g.id === t.goalId)).reduce((s, t) => s + t.amount, 0);
    const goalShare = savingsGoals.reduce((s, g) => s + g.allocated, 0) - contributedSince;
    const f = forecast(data, { start, end: addMonths(start, 12), mode: 'base', ignoreReconciliation: true, startingLiquid: liquidAt, startingProtected: Math.max(0, goalShare) });
    const snap = snapshotFromForecast(f, true, data);
    snap.id = `fs_demo_${i}`;
    snap.createdAt = stamp(start, 8);
    data.forecastSnapshots.push(snap);
  }

  // ── Net worth history (month ends) ──────────────────────────────────────
  const nws: NetWorthSnapshot[] = [];
  for (let i = 6; i >= 1; i--) {
    const date = endOfMonth(addMonths(today, -i));
    const balances = accountBalancesOn(data, date);
    let assetsTotal = 0;
    let liabilities = 0;
    for (const a of accounts) {
      const b = balances[a.id] ?? 0;
      if (a.type === 'credit_card') liabilities += Math.max(0, -b);
      else assetsTotal += Math.max(0, b);
    }
    for (const a of assets) if (!a.accountId) assetsTotal += a.valuations.find((v) => v.date === date)?.value ?? a.value;
    for (const d of debts) if (!d.linkedAccountId) liabilities += principalOn(d, tx, date);
    const liquid = ['acc_checking', 'acc_savings', 'acc_cash', 'acc_wallet'].reduce((s, id) => s + (balances[id] ?? 0), 0);
    nws.push({ id: `nw_demo_${i}`, date, assets: assetsTotal, liabilities, liquid });
  }
  data.netWorthSnapshots = nws;
  return data;
}

function accountBalancesOn(data: FinanceData, date: ISODate): Record<string, Minor> {
  const now = accountBalances(data);
  const out = { ...now };
  for (const t of data.transactions) {
    if (t.status !== 'completed' || t.date <= date) continue;
    for (const id of [t.accountId, t.toAccountId]) if (id && out[id] != null) out[id] -= transactionEffect(t, id);
  }
  return out;
}

function balanceOnDate(data: FinanceData, date: ISODate, ids: string[]): Minor {
  const b = accountBalancesOn(data, date);
  return ids.reduce((s, id) => s + (b[id] ?? 0), 0);
}

/** Reverse amortization: principal on a past date from today's principal and later payments. */
function principalOn(d: Debt, tx: Transaction[], date: ISODate): Minor {
  const r = d.interestModel === 'amortizing' && d.apr ? d.apr / 100 / 12 : 0;
  const later = tx.filter((t) => t.debtId === d.id && t.date > date).sort((a, b) => (a.date < b.date ? 1 : -1));
  let bal = d.principal;
  for (const p of later) bal = roundMinor((bal + p.amount) / (1 + r));
  return bal;
}

/** True when a demo dataset is old enough that its dates should be regenerated. */
export function demoIsStale(data: FinanceData, today: ISODate): boolean {
  if (data.workspace !== 'demo' || !data.meta.generatedOn) return false;
  return addDays(data.meta.generatedOn, 3) < today;
}

export { amortize };
