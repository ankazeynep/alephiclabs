import { describe, expect, it } from 'vitest';
import { buildPurchasePlan, compareStrategies, createCache, earliestAffordableDate, evaluatePurchase, maxAffordable, defaultPurchaseInput } from '../purchase';
import { compareScenario, scenarioEvents, SCENARIO_TEMPLATES } from '../scenario';
import { buildDemoData } from '../demo';
import { accountBalances, cashPosition } from '../balances';
import { forecast } from '../forecast';
import { addMonths } from '../dates';
import { generateAlerts, financialHealth } from '../health';
import { makeBackup, validateBackup, transactionsCsv, forecastCsv } from '../backup';
import { actualVsForecast } from '../reports';
import { account, bill, data, income, TODAY } from './fixtures';
import type { PurchaseInput } from '../types';

const purchase = (price: number | null, extra: Partial<PurchaseInput> = {}): PurchaseInput => ({ ...defaultPurchaseInput(TODAY, 'chk'), name: 'Test', price, ...extra });

describe('affordability rules', () => {
  // $1,000 unallocated, $300 operating reserve, no other future events.
  const base = () => data({ accounts: [account('chk', 100000)], prefs: { minReserve: 30000 } as any });

  it('$700 upfront preserves the reserve; $701 breaches it', () => {
    const d = base();
    const ok = evaluatePurchase(d, purchase(70000), { today: TODAY });
    const over = evaluatePurchase(d, purchase(70100), { today: TODAY });
    expect(ok.purchaseFacts.availableMin).toBe(0);
    expect(['comfortable', 'affordable']).toContain(ok.verdict);
    expect(ok.verdict).toBe('affordable');
    expect(over.purchaseFacts.availableMin).toBe(-100);
    expect(over.verdict).toBe('stretch');
  });
  it('maximum affordable purchase is exactly $700', () => {
    const r = maxAffordable(base(), purchase(null), 'affordable', { today: TODAY });
    expect(r.status).toBe('ok');
    expect(r.amount).toBe(70000);
  });
  it('classifies the full range of outcomes', () => {
    const d = base();
    d.accounts.push(account('sav', 50000, { type: 'savings' }));
    d.goals.push({ id: 'ef', name: 'Emergency', kind: 'emergency', target: 50000, allocated: 50000, allocatedAsOf: TODAY, priority: 'high', accountId: 'sav', isEmergencyFund: true, createdAt: '', updatedAt: '' });
    expect(evaluatePurchase(d, purchase(10000), { today: TODAY }).verdict).toBe('comfortable');
    expect(evaluatePurchase(d, purchase(60000), { today: TODAY }).verdict).toBe('affordable');
    expect(evaluatePurchase(d, purchase(90000), { today: TODAY }).verdict).toBe('stretch');
    const hr = evaluatePurchase(d, purchase(120000), { today: TODAY });
    expect(hr.verdict).toBe('high_risk');
    expect(hr.goalsAtRisk[0]).toMatchObject({ id: 'ef', amount: 20000 });
    expect(evaluatePurchase(d, purchase(160000), { today: TODAY }).verdict).toBe('not_affordable');
    expect(evaluatePurchase(d, purchase(null), { today: TODAY }).verdict).toBe('insufficient_data');
  });
  it('flags purchases that rely on uncertain income', () => {
    const d = base();
    d.incomes.push(income('gig', 100000, '2027-03-15', { certainty: 'expected', schedule: { frequency: 'once', start: '2027-03-15' } }));
    d.obligations.push(bill('rent', 100000, '2027-03-20', { schedule: { frequency: 'once', start: '2027-03-20' } }));
    // base mode: the gig pays the rent; conservative: it does not
    const r = evaluatePurchase(d, purchase(60000, { date: '2027-03-16' }), { today: TODAY, mode: 'base' });
    expect(r.reliesOnUncertainIncome).toBe(true);
    expect(r.verdict).toBe('high_risk');
  });
  it('identifies baseline problems instead of blaming the purchase', () => {
    const d = base();
    d.obligations.push(bill('tax', 200000, '2027-04-01', { schedule: { frequency: 'once', start: '2027-04-01' } }));
    const r = evaluatePurchase(d, purchase(5000, { date: '2027-04-10' }), { today: TODAY });
    expect(r.baselineIssues.length).toBeGreaterThan(0);
    expect(r.baselineIssues[0].text).toMatch(/Even without this purchase/);
  });
  it('never modifies the baseline records', () => {
    const d = buildDemoData(TODAY);
    const snapshot = JSON.stringify(d);
    evaluatePurchase(d, d.simulations[0].input, { today: TODAY });
    compareScenario(d, d.scenarios[0], TODAY);
    expect(JSON.stringify(d)).toBe(snapshot);
  });
  it('requires the APR or total cost for interest-bearing financing', () => {
    const p = buildPurchasePlan(purchase(100000, { method: 'financed', installmentCount: 12, apr: null }));
    expect(p.valid).toBe(false);
    expect(p.missing.join(' ')).toMatch(/APR/);
    const withCost = buildPurchasePlan(purchase(100000, { method: 'financed', installmentCount: 12, apr: null, financingCostOverride: 6000 }));
    expect(withCost.valid).toBe(true);
    expect(withCost.installmentTotal).toBe(106000);
  });
  it('financed purchases amortize to the cent', () => {
    const p = buildPurchasePlan(purchase(1000000, { method: 'financed', installmentCount: 24, apr: 9.9, upfront: 200000, fees: 5000 }));
    const inst = p.payments.filter((x) => x.kind === 'installment');
    expect(inst).toHaveLength(24);
    const interest = inst.reduce((s, x) => s + (x.interest ?? 0), 0);
    expect(inst.reduce((s, x) => s + x.amount, 0)).toBe(800000 + interest);
    expect(p.financingCost).toBe(interest + 5000);
  });
  it('three interest-free installments of a $100 item sum to exactly $100 on their dates', () => {
    const p = buildPurchasePlan(purchase(10000, { method: 'installments', installmentCount: 3, firstPaymentDate: '2027-03-31' }));
    const inst = p.payments.filter((x) => x.kind === 'installment');
    expect(inst.map((x) => x.amount)).toEqual([3334, 3333, 3333]);
    expect(inst.map((x) => x.date)).toEqual(['2027-03-31', '2027-04-30', '2027-05-31']);
    expect(p.financingCost).toBe(0);
  });
  it('flags edited installments that no longer add up', () => {
    const p = buildPurchasePlan(purchase(10000, { method: 'installments', installmentCount: 3, scheduleOverrides: { 0: 5000 } }));
    expect(p.installmentsMatchTotal).toBe(false);
    expect(p.warnings[0]).toMatch(/differs/);
  });
});

describe('earliest affordable date', () => {
  it('finds the first date after enough income arrives', () => {
    const d = data({ accounts: [account('chk', 50000)], prefs: { minReserve: 0 } as any });
    d.incomes.push(income('pay', 100000, '2027-04-01'));
    const r = earliestAffordableDate(d, purchase(120000), 'affordable', { today: TODAY });
    expect(r.status).toBe('ok');
    // On payday itself payments are assumed to leave before income arrives, so the day after
    expect(r.date).toBe('2027-04-02');
  });
  it('says so when no date works within the horizon', () => {
    const d = data({ accounts: [account('chk', 50000)] });
    const r = earliestAffordableDate(d, purchase(120000), 'affordable', { today: TODAY, searchMonths: 6 });
    expect(r.status).toBe('none');
    expect(r.date).toBeNull();
  });
  it('maximum is bounded and reports insufficient data without an account', () => {
    expect(maxAffordable(data(), purchase(null), 'affordable', { today: TODAY }).status).toBe('insufficient_data');
  });
});

describe('strategy comparison', () => {
  it('does not prefer a longer plan just because the payment is lower', () => {
    const d = data({ accounts: [account('chk', 1000000)], prefs: { minReserve: 0 } as any });
    const rows = compareStrategies(d, purchase(300000, { method: 'financed', apr: 12, installmentCount: 12 }), { today: TODAY });
    const longer = rows.find((r) => r.key === 'longer')!;
    const current = rows.find((r) => r.key === 'current')!;
    expect(longer.periodic!).toBeLessThan(current.periodic!);
    expect(longer.recommended).toBeFalsy();
    expect(rows.find((r) => r.recommended)!.totalCost!).toBeLessThanOrEqual(current.totalCost!);
  });
});

describe('scenarios', () => {
  it('are isolated and combine several changes', () => {
    const d = data({ accounts: [account('chk', 500000)] });
    d.incomes.push(income('salary', 400000, '2027-04-01'));
    d.obligations.push(bill('rent', 150000, '2027-04-01', { categoryId: 'housing' }));
    const before = JSON.stringify(d);
    const r = compareScenario(
      d,
      {
        caseType: 'base',
        horizonMonths: 6,
        changes: [
          { id: 'a', kind: 'income_change', target: 'primary', mode: 'percent', percent: -20, start: TODAY },
          { id: 'b', kind: 'expense_change', target: 'housing', delta: 20000, start: TODAY },
          { id: 'c', kind: 'one_time_expense', name: 'Surprise', amount: 150000, date: '2027-05-01' },
          { id: 'd', kind: 'new_debt', name: 'Loan', proceeds: 0, payment: 10000, count: 3, start: TODAY, frequency: 'monthly' },
        ],
      },
      TODAY,
    );
    expect(JSON.stringify(d)).toBe(before);
    // 6 months: income −80,000 × 6, rent +20,000 × 6, −150,000 once, −10,000 × 3
    expect(r.cashFlowChange).toBe(-(80000 * 6 + 20000 * 6 + 150000 + 30000));
  });
  it('income loss produces a runway and recovery date', () => {
    const d = data({ accounts: [account('chk', 300000)] });
    d.incomes.push(income('salary', 400000, '2027-04-01'));
    d.obligations.push(bill('rent', 200000, '2027-04-01'));
    const r = compareScenario(d, { caseType: 'base', horizonMonths: 12, changes: [{ id: 'x', kind: 'income_change', target: 'primary', mode: 'stop', start: TODAY, end: '2027-06-30' }] }, TODAY);
    expect(r.scenario.metrics.liquid.firstBreach).toBe('2027-05-01');
    expect(r.runwayMonths).toBeCloseTo(1.7, 0);
    expect(r.scenario.metrics.liquid.recovery).not.toBeNull();
  });
  it('cancelling subscriptions and paying off debt work on events only', () => {
    const d = buildDemoData(TODAY);
    const t = SCENARIO_TEMPLATES.find((x) => x.key === 'cancel_subs')!;
    const changes = t.build(d, TODAY);
    const { events } = scenarioEvents(d, { changes }, TODAY, addMonths(TODAY, 3), 'base');
    expect(events.some((e) => e.kind === 'subscription')).toBe(false);
    expect(d.obligations.filter((o) => o.kind === 'subscription').every((o) => o.active)).toBe(true);
    const payoff = SCENARIO_TEMPLATES.find((x) => x.key === 'payoff_debt')!.build(d, TODAY);
    const r = compareScenario(d, { caseType: 'base', horizonMonths: 24, changes: payoff }, TODAY);
    expect(r.scenario.events.some((e) => e.label.includes('extra payment'))).toBe(true);
  });
  it('every template builds valid changes for the demo profile', () => {
    const d = buildDemoData(TODAY);
    for (const t of SCENARIO_TEMPLATES) {
      const r = compareScenario(d, { caseType: 'base', horizonMonths: 12, changes: t.build(d, TODAY) }, TODAY);
      expect(r.scenario.days.length).toBeGreaterThan(300);
    }
  });
});

describe('demo profile', () => {
  const today = '2026-12-12';
  const d = buildDemoData(today);
  it('is internally consistent: balances derive from the transactions shown', () => {
    const b = accountBalances(d);
    expect(b.acc_checking).toBe(485000);
    expect(b.acc_card).toBe(-184000);
    expect(Object.values(b).every(Number.isInteger)).toBe(true);
    for (const a of d.accounts.filter((x) => x.type !== 'credit_card')) expect(a.openingBalance).toBeGreaterThan(0);
    const holdings = d.assets.filter((a) => a.accountId === 'acc_brokerage').reduce((s, a) => s + a.value, 0);
    expect(holdings).toBe(b.acc_brokerage);
    // goals in savings never exceed the balance
    expect(d.goals.filter((g) => g.accountId === 'acc_savings').reduce((s, g) => s + g.allocated, 0)).toBeLessThanOrEqual(b.acc_savings);
  });
  it('demonstrates different affordability outcomes', () => {
    const cache = createCache();
    const verdicts = Object.fromEntries(d.simulations.map((s) => [s.id, evaluatePurchase(d, s.input, { today, cache }).verdict]));
    expect(verdicts.sim_headphones).toBe('comfortable');
    expect(verdicts.sim_sofa).toBe('affordable');
    expect(verdicts.sim_laptop).toBe('stretch');
    expect(verdicts.sim_trip).toBe('high_risk');
    expect(verdicts.sim_car).toBe('not_affordable');
    const later = earliestAffordableDate(d, d.simulations.find((s) => s.id === 'sim_trip')!.input, 'affordable', { today, cache });
    expect(later.status).toBe('ok');
    expect(later.date! > today).toBe(true);
  });
  it('produces explainable insights, health and history', () => {
    const alerts = generateAlerts(d, today);
    expect(alerts.length).toBeGreaterThan(3);
    expect(alerts.every((a) => a.basis.length > 0)).toBe(true);
    expect(financialHealth(d, today).dimensions).toHaveLength(8);
    const avf = actualVsForecast(d, today);
    expect(avf.length).toBeGreaterThanOrEqual(3);
    expect(avf[1].rows[0].forecast).toBeGreaterThan(0);
    // unplanned categories roll into the everyday buckets instead of showing as separate rows
    for (const p of avf) {
      const ids = p.categories.map((c) => c.categoryId);
      expect(new Set(ids).size).toBe(ids.length);
      for (const c of p.categories) {
        const known = c.categoryId.startsWith('everyday_') || c.categoryId === 'other' || d.categories.some((x) => x.id === c.categoryId);
        expect(known).toBe(true);
        if (c.actual !== 0 && !c.categoryId.startsWith('everyday_')) expect(c.forecast !== 0 || c.categoryId === 'other').toBe(true);
      }
    }
    expect(cashPosition(d).available).toBeGreaterThan(0);
  });
  it('is regenerated relative to any date', () => {
    const later = buildDemoData('2028-02-29');
    expect(accountBalances(later).acc_checking).toBe(485000);
    expect(forecast(later, { start: '2028-02-29', end: '2029-02-28', mode: 'base' }).days.length).toBe(366);
  });
});

describe('backup import and export', () => {
  it('round-trips a full dataset', () => {
    const d = buildDemoData(TODAY);
    const file = JSON.parse(JSON.stringify(makeBackup(d, 'Foresight')));
    const v = validateBackup(file, TODAY);
    expect(v.ok).toBe(true);
    expect(v.data!.transactions.length).toBe(d.transactions.length);
    expect(v.data!.workspace).toBe('personal');
  });
  it('rejects malformed or incompatible files without applying anything', () => {
    expect(validateBackup('nope', TODAY).ok).toBe(false);
    expect(validateBackup({ format: 'other' }, TODAY).errors[0]).toMatch(/not a Foresight backup/);
    const d = buildDemoData(TODAY);
    const newer = { ...makeBackup(d, 'Foresight'), schemaVersion: 999 };
    expect(validateBackup(newer, TODAY).errors[0]).toMatch(/newer version/);
    const broken = JSON.parse(JSON.stringify(makeBackup(d, 'Foresight')));
    broken.data.transactions[0].amount = '12.5';
    broken.data.incomes[0].accountId = 'missing';
    const v = validateBackup(broken, TODAY);
    expect(v.ok).toBe(false);
    expect(v.errors.join(' ')).toMatch(/amount/);
  });
  it('exports CSV with escaping', () => {
    const d = buildDemoData(TODAY);
    d.transactions[0].description = 'Comma, "quoted"';
    const csv = transactionsCsv(d);
    expect(csv.split('\n')[0]).toBe('date,type,status,description,category,account,to_account,amount,currency,tags,notes');
    expect(csv).toContain('"Comma, ""quoted"""');
    const f = forecast(d, { start: TODAY, end: addMonths(TODAY, 3), mode: 'base' });
    expect(forecastCsv(f, d, 'daily').split('\n').length).toBe(f.days.length + 2);
  });
});
