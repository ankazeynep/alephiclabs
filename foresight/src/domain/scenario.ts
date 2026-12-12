import { accountBalances, cashPosition, debtBalance } from './balances';
import { addDays, addMonths, diffDays, ISODate } from './dates';
import { projectDebtFromToday } from './debts';
import { buildEvents, ForecastEvent, ForecastMode, ForecastResult, overdueSince, runForecast } from './forecast';
import { Minor, roundMinor } from './money';
import { buildPurchasePlan, monthlyEssentialSpending, purchaseEvents } from './purchase';
import { occurrences } from './schedule';
import type { FinanceData, IncomeSource, Scenario, ScenarioCase, ScenarioChange } from './types';
import { newId } from './ids';

export function caseMode(c: ScenarioCase, custom?: ForecastMode): ForecastMode {
  switch (c) {
    case 'optimistic':
      return 'optimistic';
    case 'conservative':
      return 'conservative';
    case 'custom':
      return custom ?? 'base';
    default:
      return 'base';
  }
}

/** The largest active salary (or, failing that, income) source by monthly amount. */
export function primaryIncome(data: FinanceData): IncomeSource | undefined {
  const active = data.incomes.filter((i) => i.active);
  const salary = active.filter((i) => i.type === 'salary');
  const pool = salary.length ? salary : active;
  return pool.slice().sort((a, b) => monthly(b) - monthly(a))[0];
}

function monthly(i: IncomeSource): number {
  const perYear = occurrences(i.schedule, '2000-01-01', '2000-12-31').length || 12;
  return i.amount * perYear;
}

function inRange(date: ISODate, start: ISODate, end?: ISODate | null) {
  return date >= start && (!end || date <= end);
}

/**
 * Apply scenario changes to a copy of the baseline events. The user's records are never
 * modified: scenarios work entirely on generated events.
 */
export function scenarioEvents(data: FinanceData, scenario: Pick<Scenario, 'changes'>, start: ISODate, end: ISODate, mode: ForecastMode): { events: ForecastEvent[]; notes: string[] } {
  let events = buildEvents(data, { start, end, mode }).map((e) => ({ ...e, source: { ...e.source } }));
  const notes: string[] = [];
  const extra: ForecastEvent[] = [];
  const primary = primaryIncome(data);
  const balances = accountBalances(data);
  const housing = data.obligations.filter((o) => o.active && o.categoryId === 'housing');

  const scaleEvent = (e: ForecastEvent, factor: number): ForecastEvent => {
    const amount = roundMinor(e.amount * factor);
    const ratio = e.amount ? amount / e.amount : 0;
    return { ...e, amount, liquidDelta: roundMinor(e.liquidDelta * ratio), protectedDelta: roundMinor(e.protectedDelta * ratio), netWorthDelta: roundMinor(e.netWorthDelta * ratio) };
  };
  const addAmount = (e: ForecastEvent, delta: Minor): ForecastEvent => {
    const amount = Math.max(0, e.amount + delta);
    const ratio = e.amount ? amount / e.amount : 0;
    return { ...e, amount, liquidDelta: roundMinor(e.liquidDelta * ratio), netWorthDelta: roundMinor(e.netWorthDelta * ratio) };
  };
  const mk = (c: ScenarioChange, date: ISODate, label: string, amount: Minor, dir: 'in' | 'out', extraProps: Partial<ForecastEvent> = {}): ForecastEvent => ({
    id: `scn:${c.id}:${date}:${extra.length}`,
    date,
    label,
    kind: 'scenario',
    group: dir === 'in' ? 'income' : 'oneTime',
    source: { type: 'scenario', id: c.id, occurrence: date },
    amount,
    liquidDelta: dir === 'in' ? amount : -amount,
    protectedDelta: 0,
    netWorthDelta: dir === 'in' ? amount : -amount,
    ...extraProps,
  });

  for (const c of scenario.changes) {
    switch (c.kind) {
      case 'income_change': {
        const ids = c.target === 'all' ? data.incomes.map((i) => i.id) : c.target === 'primary' ? (primary ? [primary.id] : []) : [c.target];
        if (!ids.length) notes.push('No matching income source was found for an income change.');
        const factor = c.mode === 'stop' ? 0 : 1 + (c.percent ?? 0) / 100;
        events = events
          .map((e) => (e.source.type === 'income' && ids.includes(e.source.id) && inRange(e.date, c.start, c.end) ? scaleEvent(e, factor) : e))
          .filter((e) => !(e.source.type === 'income' && e.amount === 0));
        break;
      }
      case 'new_income':
        for (const d of occurrences(c.schedule, start, end)) extra.push(mk(c, d, c.name, c.amount, 'in', { certainty: c.certainty, group: 'income', categoryId: 'income' }));
        break;
      case 'one_time_income':
        if (c.date >= start && c.date <= end) extra.push(mk(c, c.date, c.name, c.amount, 'in', { certainty: c.certainty, group: 'income', categoryId: 'income' }));
        break;
      case 'expense_change': {
        const ids = c.target === 'housing' ? housing.map((h) => h.id) : [c.target];
        if (!ids.length) {
          notes.push('No housing bill is recorded, so the housing change is added as a new monthly cost.');
          if (c.delta) for (const d of occurrences({ frequency: 'monthly', start: c.start }, start, end)) extra.push(mk(c, d, 'Housing change', c.delta, 'out', { group: 'expense', categoryId: 'housing', essential: true }));
          break;
        }
        events = events.map((e) => {
          if (e.source.type !== 'obligation' || !ids.includes(e.source.id) || e.date < c.start) return e;
          if (c.percent != null) return scaleEvent(e, 1 + c.percent / 100);
          return addAmount(e, c.delta ?? 0);
        });
        break;
      }
      case 'new_expense':
        for (const d of occurrences(c.schedule, start, end)) extra.push(mk(c, d, c.name, c.amount, 'out', { group: 'expense', essential: c.essential, categoryId: 'other' }));
        break;
      case 'one_time_expense':
        if (c.date >= start && c.date <= end) extra.push(mk(c, c.date, c.name, c.amount, 'out', { categoryId: 'other' }));
        break;
      case 'cancel_obligations':
        events = events.filter((e) => !(e.source.type === 'obligation' && c.ids.includes(e.source.id) && e.date >= c.start));
        break;
      case 'discretionary_cut': {
        const factor = Math.max(0, 1 - c.percent / 100);
        events = events.map((e) => {
          if (e.date < c.start) return e;
          if ((e.kind === 'everyday' && !e.essential) || (e.source.type === 'obligation' && e.essential === false)) return scaleEvent(e, factor);
          return e;
        });
        break;
      }
      case 'expense_stress': {
        const factor = 1 + c.percent / 100;
        events = events.map((e) => (e.date >= c.start && e.group === 'expense' ? scaleEvent(e, factor) : e));
        break;
      }
      case 'savings_change': {
        events = events.map((e) => {
          if (e.source.type !== 'goal' || e.date < c.start || (c.goalId !== 'all' && e.source.id !== c.goalId)) return e;
          if (c.percent != null) return scaleEvent(e, 1 + c.percent / 100);
          if (c.amount != null) return e.amount ? scaleEvent(e, c.amount / e.amount) : e;
          return e;
        });
        events = events.filter((e) => !(e.source.type === 'goal' && e.amount <= 0));
        break;
      }
      case 'debt_extra': {
        const debt = data.debts.find((d) => d.id === c.debtId);
        if (!debt) {
          notes.push('A debt in this scenario no longer exists.');
          break;
        }
        const proj = projectDebtFromToday(debt, { accounts: data.accounts, balances, transactions: data.transactions, today: start, overdueSince: overdueSince(data, start) }, { until: end, extraPayments: [{ date: c.date, amount: c.amount }] });
        events = events.filter((e) => !(e.source.type === 'debt' && e.source.id === debt.id));
        for (const p of proj.payments) {
          if (p.date < start || p.date > end) continue;
          extra.push({
            id: `scn:${c.id}:${p.date}:${p.extra ? 'x' : 'r'}`,
            date: p.date,
            label: p.extra ? `${debt.name} extra payment` : debt.name,
            kind: 'debt',
            group: 'debt',
            source: { type: 'debt', id: debt.id, occurrence: p.date },
            amount: p.amount,
            liquidDelta: -p.amount,
            protectedDelta: 0,
            netWorthDelta: p.interest != null ? -p.interest : 0,
            categoryId: 'debt',
            essential: true,
            interest: p.interest,
          });
        }
        if (!proj.interestKnown) notes.push(`${debt.name}: interest terms are unknown, so interest savings are not calculated.`);
        break;
      }
      case 'new_debt': {
        if (c.proceeds > 0 && c.start >= start && c.start <= end) extra.push(mk(c, c.start, `${c.name} proceeds`, c.proceeds, 'in', { group: 'oneTime', netWorthDelta: 0 }));
        const freq = c.frequency === 'weekly' ? 'weekly' : c.frequency === 'biweekly' ? 'biweekly' : 'monthly';
        const first = freq === 'monthly' ? addMonths(c.start, 1) : c.start;
        const dates = occurrences({ frequency: freq, start: first }, first, addMonths(first, 12 * 40)).slice(0, c.count);
        for (const d of dates) if (d >= start && d <= end) extra.push(mk(c, d, c.name, c.payment, 'out', { group: 'debt', kind: 'debt', categoryId: 'debt', essential: true, netWorthDelta: 0 }));
        if (c.payment * c.count > c.proceeds) notes.push(`${c.name}: total repayments exceed the amount borrowed by ${roundMinor(c.payment * c.count - c.proceeds) / 100}.`);
        break;
      }
      case 'purchase': {
        const plan = buildPurchasePlan(c.input, end);
        if (!plan.valid) {
          notes.push(`Purchase "${c.input.name || 'unnamed'}" is missing ${plan.missing.join(', ')}.`);
          break;
        }
        extra.push(...purchaseEvents(data, c.input, plan, `scn:${c.id}`));
        break;
      }
    }
  }
  const all = events.concat(extra).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return { events: all, notes };
}

export interface ScenarioComparison {
  mode: ForecastMode;
  baseline: ForecastResult;
  scenario: ForecastResult;
  notes: string[];
  cashFlowChange: Minor;
  netWorthChange: Minor | null;
  /** Months until cash runs out under the scenario (null = not within horizon). */
  runwayMonths: number | null;
  /** Liquid cash ÷ monthly essential spending (static runway). */
  staticRunwayMonths: number | null;
  recoveryDate: ISODate | null;
  goalContributionChange: Minor;
}

export function compareScenario(data: FinanceData, scenario: Pick<Scenario, 'changes' | 'caseType' | 'customMode' | 'horizonMonths'>, today: ISODate): ScenarioComparison {
  const mode = caseMode(scenario.caseType, scenario.customMode);
  const end = addMonths(today, Math.max(1, scenario.horizonMonths || 12));
  const pos = cashPosition(data);
  const run = (events: ForecastEvent[]) =>
    runForecast(events, { start: today, end, mode, startingLiquid: pos.liquid, startingProtected: pos.protected, reserve: data.prefs.minReserve, monthStartDay: data.prefs.monthStartDay });
  const baseline = run(buildEvents(data, { start: today, end, mode }));
  const { events, notes } = scenarioEvents(data, scenario, today, end, mode);
  const sc = run(events);
  const essential = monthlyEssentialSpending(data);
  const gap = sc.metrics.liquid.firstBreach;
  const goalSum = (f: ForecastResult) => f.events.filter((e) => e.group === 'savings').reduce((s, e) => s + e.amount, 0);
  return {
    mode,
    baseline,
    scenario: sc,
    notes,
    cashFlowChange: sc.metrics.endLiquid - baseline.metrics.endLiquid,
    netWorthChange: sc.metrics.netWorthChange - baseline.metrics.netWorthChange,
    runwayMonths: gap ? Math.round((diffDays(gap, today) / 30.4375) * 10) / 10 : null,
    staticRunwayMonths: essential > 0 ? Math.round((pos.liquid / essential) * 10) / 10 : null,
    recoveryDate: sc.metrics.available.recovery,
    goalContributionChange: goalSum(sc) - goalSum(baseline),
  };
}

// ─── Templates ──────────────────────────────────────────────────────────────

export interface ScenarioTemplate {
  key: string;
  title: string;
  description: string;
  icon: string;
  build: (data: FinanceData, today: ISODate) => ScenarioChange[];
}

const id = () => newId('chg_');

export const SCENARIO_TEMPLATES: ScenarioTemplate[] = [
  { key: 'lose_income', title: 'Lose my primary income', description: 'Your main salary stops for three months.', icon: 'user-x', build: (_d, t) => [{ id: id(), kind: 'income_change', target: 'primary', mode: 'stop', start: t, end: addMonths(t, 3) }] },
  { key: 'reduce_income', title: 'Reduce my income', description: 'Your main income falls by 20%.', icon: 'trending-down', build: (_d, t) => [{ id: id(), kind: 'income_change', target: 'primary', mode: 'percent', percent: -20, start: t }] },
  { key: 'increase_income', title: 'Increase my income', description: 'A 10% raise from next month.', icon: 'trending-up', build: (_d, t) => [{ id: id(), kind: 'income_change', target: 'primary', mode: 'percent', percent: 10, start: addMonths(t, 1) }] },
  {
    key: 'change_jobs',
    title: 'Change jobs',
    description: 'Current salary ends; a new one starts after a two-week gap.',
    icon: 'briefcase',
    build: (d, t) => {
      const p = primaryIncome(d);
      const startNew = addMonths(t, 1);
      return [
        { id: id(), kind: 'income_change', target: 'primary', mode: 'stop', start: startNew },
        { id: id(), kind: 'new_income', name: 'New salary', amount: p ? roundMinor(p.amount * 1.08) : 400000, schedule: { frequency: p?.schedule.frequency ?? 'monthly', start: addDays(startNew, 14) }, certainty: 'expected' },
      ];
    },
  },
  { key: 'bonus', title: 'Receive a bonus', description: 'A one-time bonus next month.', icon: 'gift', build: (_d, t) => [{ id: id(), kind: 'one_time_income', name: 'Bonus', amount: 200000, date: addMonths(t, 1), certainty: 'expected' }] },
  { key: 'rent_up', title: 'Increase my rent', description: 'Housing costs rise by $200 a month.', icon: 'home', build: (_d, t) => [{ id: id(), kind: 'expense_change', target: 'housing', delta: 20000, start: addMonths(t, 1) }] },
  {
    key: 'move',
    title: 'Move to a new home',
    description: 'New rent plus one-time moving costs.',
    icon: 'truck',
    build: (_d, t) => [
      { id: id(), kind: 'expense_change', target: 'housing', percent: 15, start: addMonths(t, 2) },
      { id: id(), kind: 'one_time_expense', name: 'Moving costs & deposit', amount: 250000, date: addMonths(t, 2) },
    ],
  },
  { key: 'unexpected', title: 'Add an unexpected expense', description: 'A $1,500 surprise expense in two weeks.', icon: 'alert-triangle', build: (_d, t) => [{ id: id(), kind: 'one_time_expense', name: 'Unexpected expense', amount: 150000, date: addDays(t, 14) }] },
  { key: 'major_purchase', title: 'Make a major purchase', description: 'A $3,000 purchase next month.', icon: 'shopping-bag', build: (_d, t) => [{ id: id(), kind: 'one_time_expense', name: 'Major purchase', amount: 300000, date: addMonths(t, 1) }] },
  {
    key: 'cancel_subs',
    title: 'Cancel subscriptions',
    description: 'Stop all active subscriptions from today.',
    icon: 'scissors',
    build: (d, t) => [{ id: id(), kind: 'cancel_obligations', ids: d.obligations.filter((o) => o.kind === 'subscription' && o.active).map((o) => o.id), start: t }],
  },
  {
    key: 'payoff_debt',
    title: 'Pay off a debt early',
    description: 'Clear your smallest debt next month.',
    icon: 'check-circle',
    build: (d, t) => {
      const balances = accountBalances(d);
      const debt = d.debts.slice().sort((a, b) => debtBalance(a, d.accounts, balances) - debtBalance(b, d.accounts, balances)).find((x) => debtBalance(x, d.accounts, balances) > 0);
      return debt ? [{ id: id(), kind: 'debt_extra', debtId: debt.id, amount: 'payoff', date: addMonths(t, 1) }] : [];
    },
  },
  { key: 'new_debt', title: 'Take on new debt', description: 'Borrow $5,000 repaid over 24 months.', icon: 'plus-circle', build: (_d, t) => [{ id: id(), kind: 'new_debt', name: 'New loan', proceeds: 500000, payment: 23500, count: 24, start: t, frequency: 'monthly' }] },
  { key: 'more_savings', title: 'Increase savings contributions', description: 'Raise every goal contribution by 50%.', icon: 'archive', build: (_d, t) => [{ id: id(), kind: 'savings_change', goalId: 'all', percent: 50, start: t }] },
  { key: 'unpaid_leave', title: 'Take unpaid leave', description: 'Two months without your main income.', icon: 'pause-circle', build: (_d, t) => [{ id: id(), kind: 'income_change', target: 'primary', mode: 'stop', start: addMonths(t, 1), end: addMonths(t, 3) }] },
  { key: 'cut_spending', title: 'Reduce discretionary spending', description: 'Cut discretionary spending by 25%.', icon: 'minus-circle', build: (_d, t) => [{ id: id(), kind: 'discretionary_cut', percent: 25, start: t }] },
  { key: 'custom', title: 'Create a custom scenario', description: 'Start empty and add your own changes.', icon: 'sliders', build: () => [] },
];

export function describeChange(c: ScenarioChange, data: FinanceData, fmt: (m: Minor) => string, fd: (d: ISODate) => string): string {
  switch (c.kind) {
    case 'income_change': {
      const who = c.target === 'primary' ? 'Primary income' : c.target === 'all' ? 'All income' : data.incomes.find((i) => i.id === c.target)?.name ?? 'Income';
      const what = c.mode === 'stop' ? 'stops' : `${(c.percent ?? 0) > 0 ? '+' : ''}${c.percent}%`;
      return `${who} ${what} from ${fd(c.start)}${c.end ? ` to ${fd(c.end)}` : ''}`;
    }
    case 'new_income':
      return `New income: ${c.name}, ${fmt(c.amount)} from ${fd(c.schedule.start)}`;
    case 'one_time_income':
      return `${c.name}: +${fmt(c.amount)} on ${fd(c.date)}`;
    case 'expense_change': {
      const who = c.target === 'housing' ? 'Housing' : data.obligations.find((o) => o.id === c.target)?.name ?? 'Expense';
      return `${who} ${c.percent != null ? `${c.percent > 0 ? '+' : ''}${c.percent}%` : `${(c.delta ?? 0) >= 0 ? '+' : '−'}${fmt(Math.abs(c.delta ?? 0))}/month`} from ${fd(c.start)}`;
    }
    case 'new_expense':
      return `New cost: ${c.name}, ${fmt(c.amount)} from ${fd(c.schedule.start)}`;
    case 'one_time_expense':
      return `${c.name}: −${fmt(c.amount)} on ${fd(c.date)}`;
    case 'cancel_obligations':
      return `Cancel ${c.ids.length} recurring payment${c.ids.length === 1 ? '' : 's'} from ${fd(c.start)}`;
    case 'debt_extra': {
      const d = data.debts.find((x) => x.id === c.debtId);
      return `${d?.name ?? 'Debt'}: ${c.amount === 'payoff' ? 'pay off in full' : `extra ${fmt(c.amount)}`} on ${fd(c.date)}`;
    }
    case 'new_debt':
      return `${c.name}: borrow ${fmt(c.proceeds)}, ${c.count} × ${fmt(c.payment)}`;
    case 'savings_change':
      return `${c.goalId === 'all' ? 'All goal contributions' : data.goals.find((g) => g.id === c.goalId)?.name ?? 'Goal'} ${c.percent != null ? `${c.percent > 0 ? '+' : ''}${c.percent}%` : `→ ${fmt(c.amount ?? 0)}`} from ${fd(c.start)}`;
    case 'discretionary_cut':
      return `Discretionary spending −${c.percent}% from ${fd(c.start)}`;
    case 'expense_stress':
      return `All spending +${c.percent}% from ${fd(c.start)}`;
    case 'purchase':
      return `Purchase: ${c.input.name || 'Unnamed'} ${c.input.price ? fmt(c.input.price) : ''} on ${fd(c.input.date)}`;
  }
}
