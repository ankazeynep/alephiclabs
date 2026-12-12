import { describe, expect, it } from 'vitest';
import { buildEvents, forecast } from '../forecast';
import { projectDebt, compareExtraPayment } from '../debts';
import { addDays, addMonths } from '../dates';
import { upcomingItems, budgetReport, goalProgress, missingIncome } from '../planning';
import { account, bill, data, debt, goal, income, TODAY, txn } from './fixtures';

const end = (months: number) => addMonths(TODAY, months);

describe('daily liquidity', () => {
  it('finds a temporary $200 gap even though the final balance is positive', () => {
    const d = data({ accounts: [account('chk', 100000)] });
    d.obligations.push(bill('bill', 120000, '2027-03-15', { schedule: { frequency: 'once', start: '2027-03-15' } }));
    d.incomes.push(income('pay', 200000, '2027-03-20', { schedule: { frequency: 'once', start: '2027-03-20' } }));
    const f = forecast(d, { start: TODAY, end: '2027-03-31', mode: 'base' });
    expect(f.metrics.liquid.min).toBe(-20000);
    expect(f.metrics.liquid.firstBreach).toBe('2027-03-15');
    expect(f.metrics.maxGap).toBe(20000);
    expect(f.metrics.endLiquid).toBe(180000);
    expect(f.months[0].closing).toBe(180000);
    expect(f.months[0].status).toBe('gap');
    expect(f.metrics.liquid.recovery).toBe('2027-03-20');
  });
  it('assumes payments leave before same-day income', () => {
    const d = data({ accounts: [account('chk', 10000)] });
    d.obligations.push(bill('b', 30000, '2027-03-15', { schedule: { frequency: 'once', start: '2027-03-15' } }));
    d.incomes.push(income('i', 50000, '2027-03-15', { schedule: { frequency: 'once', start: '2027-03-15' } }));
    const f = forecast(d, { start: TODAY, end: '2027-03-20', mode: 'base' });
    const day = f.days.find((x) => x.date === '2027-03-15')!;
    expect(day.low).toBe(-20000);
    expect(day.closing).toBe(30000);
  });
});

describe('recurring generation and monthly forecast', () => {
  it('uses actual payment dates rather than multiplying a month', () => {
    const d = data({ accounts: [account('chk', 500000)] });
    d.incomes.push(income('salary', 250000, '2027-03-12', { schedule: { frequency: 'biweekly', start: '2027-03-12' } }));
    d.obligations.push(bill('rent', 180000, '2027-04-01'));
    d.obligations.push(bill('insurance', 90000, '2027-06-15', { schedule: { frequency: 'annually', start: '2027-06-15' } }));
    const f = forecast(d, { start: '2027-04-01', end: '2027-12-31', mode: 'base' });
    const byMonth = Object.fromEntries(f.months.map((m) => [m.period, m.income]));
    // biweekly from Mar 12: Apr has 2 paydays, Jul has 3
    expect(byMonth['2027-04']).toBe(500000);
    expect(byMonth['2027-07']).toBe(750000);
    const june = f.months.find((m) => m.period === '2027-06')!;
    expect(june.expenses).toBe(270000);
    expect(f.months.find((m) => m.period === '2027-05')!.expenses).toBe(180000);
    for (const m of f.months) expect(m.closing - m.opening).toBe(m.net);
  });
  it('stops income at its end date and applies future changes', () => {
    const d = data({ accounts: [account('chk', 0)] });
    d.incomes.push(income('job', 300000, '2027-04-01', { schedule: { frequency: 'monthly', start: '2027-04-01', end: '2027-06-30' }, changes: [{ effectiveDate: '2027-06-01', amount: 330000 }] }));
    const f = forecast(d, { start: TODAY, end: end(6), mode: 'base' });
    const inc = f.events.filter((e) => e.kind === 'income').map((e) => [e.date, e.amount]);
    expect(inc).toEqual([
      ['2027-04-01', 300000],
      ['2027-05-01', 300000],
      ['2027-06-01', 330000],
    ]);
  });
  it('excludes expected income from conservative forecasts unless chosen', () => {
    const d = data({ accounts: [account('chk', 0)] });
    d.incomes.push(income('salary', 300000, '2027-04-01'));
    d.incomes.push(income('freelance', 50000, '2027-04-05', { certainty: 'expected' }));
    d.incomes.push(income('bonus', 100000, '2027-04-10', { certainty: 'uncertain' }));
    const total = (mode: 'conservative' | 'base' | 'optimistic') => forecast(d, { start: TODAY, end: '2027-04-30', mode }).metrics.totalIn;
    expect(total('conservative')).toBe(300000);
    expect(total('base')).toBe(350000);
    expect(total('optimistic')).toBe(450000);
    d.prefs.includeExpectedInConservative = true;
    expect(total('conservative')).toBe(350000);
  });
  it('excludes disabled income and paused bills', () => {
    const d = data({ accounts: [account('chk', 0)] });
    d.incomes.push(income('salary', 300000, '2027-04-01', { active: false }));
    d.obligations.push(bill('gym', 5000, '2027-04-01', { active: false }));
    expect(buildEvents(d, { start: TODAY, end: end(3), mode: 'base' }).filter((e) => e.kind !== 'everyday')).toHaveLength(0);
  });
});

describe('reconciliation', () => {
  it('a completed payment linked to an occurrence removes it from the forecast (no double count)', () => {
    const d = data({ accounts: [account('chk', 100000)] });
    d.obligations.push(bill('rent', 50000, '2027-03-15'));
    const before = forecast(d, { start: TODAY, end: '2027-04-30', mode: 'base' });
    expect(before.events.filter((e) => e.source.id === 'rent')).toHaveLength(2);
    d.transactions.push(txn({ type: 'expense', amount: 50000, date: '2027-03-14', accountId: 'chk', link: { kind: 'obligation', sourceId: 'rent', occurrenceDate: '2027-03-15' } }));
    const after = forecast(d, { start: TODAY, end: '2027-04-30', mode: 'base' });
    expect(after.events.filter((e) => e.source.id === 'rent')).toHaveLength(1);
    // the payment reduced the starting balance once, and the forecast still ends the same
    expect(after.metrics.endLiquid).toBe(before.metrics.endLiquid);
  });
  it('treats recent unpaid bills as still due today and flags them', () => {
    const d = data({ accounts: [account('chk', 100000)], prefs: { trackingStart: '2027-02-01' } as any });
    d.obligations.push(bill('phone', 4000, '2027-03-05'));
    const items = upcomingItems(d, TODAY, 30);
    const overdue = items.find((i) => i.occurrence === '2027-03-05')!;
    expect(overdue.status).toBe('overdue');
    expect(overdue.date).toBe(TODAY);
  });
  it('reports past expected income that was not recorded and leaves it out of the forecast', () => {
    const d = data({ accounts: [account('chk', 0)], prefs: { trackingStart: '2027-02-01' } as any });
    d.incomes.push(income('salary', 300000, '2027-03-01'));
    expect(missingIncome(d, TODAY)).toEqual([{ incomeId: 'salary', name: 'salary', date: '2027-03-01', amount: 300000 }]);
    const f = forecast(d, { start: TODAY, end: '2027-03-31', mode: 'base' });
    expect(f.metrics.totalIn).toBe(0);
  });
});

describe('debts', () => {
  it('keeps principal and remaining scheduled payments distinct; final payment clears exactly', () => {
    const loan = debt('loan', { principal: 500000, apr: 6, paymentAmount: 50000 });
    const p = projectDebt(loan, 500000, { from: TODAY });
    expect(p.paidOff).toBe(true);
    expect(p.payments[p.payments.length - 1].balanceAfter).toBe(0);
    expect(p.remainingTotal).toBeGreaterThan(500000);
    expect(p.remainingTotal - 500000).toBe(p.totalInterest);
    expect(p.payments.reduce((s, x) => s + (x.principal ?? 0), 0)).toBe(500000);
  });
  it('interest-free debts repay principal one for one', () => {
    const p = projectDebt(debt('bnpl', { principal: 10000, interestModel: 'interest_free', paymentAmount: 3334 }), 10000, { from: TODAY });
    expect(p.payments.map((x) => x.amount)).toEqual([3334, 3334, 3332]);
    expect(p.totalInterest).toBe(0);
  });
  it('does not invent interest when terms are unknown', () => {
    const p = projectDebt(debt('d', { principal: 100000, interestModel: 'unknown', paymentAmount: 30000, remainingPayments: 4 }), 100000, { from: TODAY });
    expect(p.payments).toHaveLength(4);
    expect(p.totalInterest).toBeNull();
    expect(p.remainingTotal).toBe(120000);
    const cmp = compareExtraPayment(debt('d', { principal: 100000, interestModel: 'unknown', paymentAmount: 30000 }), 100000, TODAY, { extraPayments: [{ date: '2027-03-20', amount: 50000 }] });
    expect(cmp.interestSaved).toBeNull();
  });
  it('calculates interest savings from an extra payment only with known terms', () => {
    const loan = debt('loan', { principal: 1000000, apr: 7, paymentAmount: 30000 });
    const cmp = compareExtraPayment(loan, 1000000, TODAY, { extraPayments: [{ date: '2027-04-15', amount: 300000 }] });
    expect(cmp.interestSaved!).toBeGreaterThan(0);
    expect(cmp.monthsSooner!).toBeGreaterThan(0);
  });
  it('flags payments that do not cover interest', () => {
    const p = projectDebt(debt('d', { principal: 1000000, apr: 24, paymentAmount: 10000 }), 1000000, { from: TODAY });
    expect(p.negativeAmortization).toBe(true);
    expect(p.paidOff).toBe(false);
  });
  it('debt payments reduce liquid cash in the forecast on their dates', () => {
    const d = data({ accounts: [account('chk', 100000)] });
    d.debts.push(debt('loan', { principal: 30000, interestModel: 'interest_free', paymentAmount: 10000 }));
    const f = forecast(d, { start: TODAY, end: end(6), mode: 'base' });
    expect(f.events.filter((e) => e.kind === 'debt').map((e) => e.date)).toEqual(['2027-04-01', '2027-05-01', '2027-06-01']);
    expect(f.metrics.endLiquid).toBe(70000);
  });
});

describe('savings and reserves', () => {
  it('goal contributions between liquid accounts keep cash but protect it', () => {
    const d = data({ accounts: [account('chk', 100000), account('sav', 0, { type: 'savings' })], prefs: { minReserve: 20000 } as any });
    d.goals.push(goal('trip', { target: 30000, contribution: { amount: 10000, schedule: { frequency: 'monthly', start: '2027-04-01' }, sourceAccountId: 'chk' } }));
    const f = forecast(d, { start: TODAY, end: end(6), mode: 'base' });
    expect(f.metrics.endLiquid).toBe(100000);
    expect(f.days[f.days.length - 1].protected).toBe(30000); // stops at the target
    expect(f.days[f.days.length - 1].available).toBe(100000 - 30000 - 20000);
  });
  it('detects reserve breaches separately from funding gaps', () => {
    const d = data({ accounts: [account('chk', 100000)], prefs: { minReserve: 50000 } as any });
    d.obligations.push(bill('b', 60000, '2027-03-20', { schedule: { frequency: 'once', start: '2027-03-20' } }));
    const f = forecast(d, { start: TODAY, end: end(1), mode: 'base' });
    expect(f.metrics.liquid.firstBreach).toBeNull();
    expect(f.metrics.available.firstBreach).toBe('2027-03-20');
    expect(f.metrics.available.min).toBe(-10000);
  });
  it('projects goal completion and on-track status', () => {
    const g = goal('g', { target: 120000, allocated: 60000, targetDate: '2027-08-31', contribution: { amount: 10000, schedule: { frequency: 'monthly', start: '2027-04-01' } } });
    const p = goalProgress(g, TODAY);
    expect(p.projectedCompletion).toBe('2027-09-01');
    expect(p.status).toBe('behind');
    expect(p.requiredMonthly).toBeGreaterThan(10000);
  });
});

describe('budgets', () => {
  it('connects budgets to actual transactions without confusing allocation and spending', () => {
    const d = data({ accounts: [account('chk', 100000)] });
    d.budgets.push({ id: 'b', period: '2027-02', overall: 200000, categories: { dining: 20000 }, createdAt: '', updatedAt: '' });
    d.transactions.push(txn({ type: 'expense', amount: 15000, date: '2027-03-02', accountId: 'chk', categoryId: 'dining' }));
    d.transactions.push(txn({ type: 'refund', amount: 2000, date: '2027-03-03', accountId: 'chk', categoryId: 'dining' }));
    d.transactions.push(txn({ type: 'savings_transfer', amount: 50000, date: '2027-03-03', accountId: 'chk', toAccountId: 'chk' }));
    const r = budgetReport(d, '2027-03', TODAY);
    expect(r.inherited).toBe(true);
    const dining = r.categories.find((c) => c.categoryId === 'dining')!;
    expect(dining.spent).toBe(13000);
    expect(dining.remaining).toBe(7000);
    expect(r.overall!.spent).toBe(13000);
    expect(dining.projected!).toBeGreaterThan(dining.spent);
  });
  it('future edits do not rewrite historical budgets', () => {
    const d = data();
    d.budgets.push({ id: 'old', period: '2027-01', overall: 100000, categories: {}, createdAt: '', updatedAt: '' });
    d.budgets.push({ id: 'new', period: '2027-04', overall: 150000, categories: {}, createdAt: '', updatedAt: '' });
    expect(budgetReport(d, '2027-02', TODAY).plan!.overall).toBe(100000);
    expect(budgetReport(d, '2027-05', TODAY).plan!.overall).toBe(150000);
  });
});

describe('everyday spending assumption', () => {
  it('spreads the monthly estimate weekly with a prorated first week', () => {
    const d = data({ accounts: [account('chk', 0)], prefs: { everydayEssential: 52000, everydayWeekday: 1 } as any });
    const ev = buildEvents(d, { start: '2027-03-10', end: '2027-03-31', mode: 'base' }).filter((e) => e.kind === 'everyday');
    // weekly = 520 * 12 / 52 = 120; Mar 10 is a Wednesday, so 5 days are prorated before Monday Mar 15
    expect(ev[0]).toMatchObject({ date: '2027-03-10', amount: 8571 });
    expect(ev.slice(1).map((e) => e.date)).toEqual(['2027-03-15', '2027-03-22', '2027-03-29']);
    expect(ev[1].amount).toBe(12000);
  });
});

describe('dates are honoured exactly', () => {
  it('places installment-like obligations on their scheduled dates', () => {
    const d = data({ accounts: [account('chk', 100000)] });
    d.transactions.push(txn({ type: 'expense', amount: 5000, date: addDays(TODAY, 3), accountId: 'chk', status: 'scheduled' }));
    const f = forecast(d, { start: TODAY, end: end(1), mode: 'base' });
    expect(f.events.find((e) => e.source.type === 'transaction')!.date).toBe('2027-03-13');
  });
});

describe('balance freshness', () => {
  it('flags cash accounts with no activity for over 30 days, and clears once something is recorded', async () => {
    const { staleAccounts, generateAlerts } = await import('../health');
    const old = addDays(TODAY, -45);
    const stamp = `${old}T00:00:00.000Z`;
    const d = data({ accounts: [account('chk', 100000, { openingDate: old, openingSetAt: stamp }), account('card', -5000, { type: 'credit_card', openingDate: old, openingSetAt: stamp })] });
    expect(staleAccounts(d, TODAY).map((a) => a.id)).toEqual(['chk']);
    expect(generateAlerts(d, TODAY).some((a) => a.title === 'Check your balances')).toBe(true);
    const fresh = { ...d, transactions: [txn({ type: 'expense', amount: 1000, date: addDays(TODAY, -3), accountId: 'chk' })] };
    expect(staleAccounts(fresh, TODAY)).toHaveLength(0);
    // a future scheduled item does not count as activity
    const scheduled = { ...d, transactions: [txn({ type: 'expense', amount: 1000, date: addDays(TODAY, 3), accountId: 'chk', status: 'scheduled' })] };
    expect(staleAccounts(scheduled, TODAY)).toHaveLength(1);
  });
});
