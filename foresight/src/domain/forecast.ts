import { accountBalances, cashPosition, isLiquidAccount, protectedByAccount } from './balances';
import { addDays, diffDays, ISODate, maxDate, PeriodKey, periodOf, weekday } from './dates';
import { projectDebtFromToday, projectDebt, settledOccurrences } from './debts';
import { Minor, roundMinor } from './money';
import { occurrences } from './schedule';
import type { Account, Certainty, FinanceData, ForecastMode, IncomeSource } from './types';

export type EventKind = 'income' | 'bill' | 'subscription' | 'debt' | 'savings' | 'everyday' | 'scheduled' | 'purchase' | 'scenario' | 'investment' | 'transfer';
export type EventGroup = 'income' | 'expense' | 'debt' | 'savings' | 'oneTime';

export interface ForecastEvent {
  id: string;
  date: ISODate;
  label: string;
  kind: EventKind;
  group: EventGroup;
  source: { type: 'income' | 'obligation' | 'debt' | 'goal' | 'transaction' | 'everyday' | 'simulation' | 'scenario'; id: string; occurrence?: ISODate };
  /** Positive display amount. */
  amount: Minor;
  /** Effect on pooled liquid cash. */
  liquidDelta: Minor;
  /** Effect on protected (set-aside) money. */
  protectedDelta: Minor;
  /** Effect on net worth (income +, spending −, interest −; transfers and principal 0). */
  netWorthDelta: Minor;
  categoryId?: string | null;
  essential?: boolean;
  certainty?: Certainty;
  overdue?: boolean;
  estimate?: boolean;
  interest?: Minor | null;
}

export interface ForecastOptions {
  start: ISODate;
  end: ISODate;
  mode: ForecastMode;
  /** Regenerate historical occurrences as originally scheduled (for snapshots of the past). */
  ignoreReconciliation?: boolean;
  /** Override starting balances (historical snapshots). */
  startingLiquid?: Minor;
  startingProtected?: Minor;
}

/** How far back unpaid bills are still treated as outstanding. */
export const OVERDUE_WINDOW_DAYS = 30;
/** Conservative forecasts assume variable bills come in this much higher. */
export const CONSERVATIVE_VARIABLE_UPLIFT = 0.1;

export function includesCertainty(mode: ForecastMode, c: Certainty, includeExpectedInConservative: boolean): boolean {
  if (c === 'confirmed') return true;
  if (c === 'expected') return mode !== 'conservative' || includeExpectedInConservative;
  return mode === 'optimistic';
}

/** Income amount in effect on a date, applying scheduled changes. */
export function incomeAmountOn(inc: IncomeSource, date: ISODate): Minor {
  let amount = inc.amount;
  const changes = [...(inc.changes ?? [])].sort((a, b) => (a.effectiveDate < b.effectiveDate ? -1 : 1));
  for (const c of changes) if (c.effectiveDate <= date) amount = c.amount;
  return amount;
}

function accountMap(accounts: Account[]) {
  return new Map(accounts.map((a) => [a.id, a]));
}

/**
 * Cash effect of money leaving an account. Spending from liquid accounts reduces liquid cash;
 * future charges to a credit card are counted when they are made (assumes they are repaid in
 * full, a conservative timing simplification). Spending from investment accounts does not
 * touch liquid cash.
 */
function outflowLiquidDelta(acc: Account | undefined, amount: Minor): Minor {
  if (!acc) return -amount;
  if (isLiquidAccount(acc) || acc.type === 'credit_card') return -amount;
  return 0;
}

function inflowLiquidDelta(acc: Account | undefined, amount: Minor): Minor {
  if (!acc) return amount;
  return isLiquidAccount(acc) ? amount : 0;
}

export function overdueSince(data: FinanceData, start: ISODate): ISODate {
  return maxDate(data.prefs.trackingStart, addDays(start, -OVERDUE_WINDOW_DAYS));
}

/**
 * Generate every dated cash event between start and end from the shared data model:
 * income, recurring obligations, debt payments, goal contributions, scheduled one-off
 * transactions and the everyday-spending assumption.
 */
export function buildEvents(data: FinanceData, opts: ForecastOptions): ForecastEvent[] {
  const { start, end, mode } = opts;
  const events: ForecastEvent[] = [];
  const accounts = accountMap(data.accounts);
  const tx = data.transactions;
  const since = opts.ignoreReconciliation ? start : overdueSince(data, start);
  const categories = new Map(data.categories.map((c) => [c.id, c]));

  // Income
  for (const inc of data.incomes) {
    if (!inc.active) continue;
    if (!includesCertainty(mode, inc.certainty, data.prefs.includeExpectedInConservative)) continue;
    const settled = opts.ignoreReconciliation ? new Set<string>() : settledOccurrences(tx, 'income', inc.id);
    const skipped = new Set(inc.skipped ?? []);
    for (const date of occurrences(inc.schedule, start, end)) {
      if (settled.has(date) || skipped.has(date)) continue;
      const amount = incomeAmountOn(inc, date);
      if (amount <= 0) continue;
      const acc = accounts.get(inc.accountId);
      events.push({
        id: `inc:${inc.id}:${date}`,
        date,
        label: inc.name,
        kind: 'income',
        group: 'income',
        source: { type: 'income', id: inc.id, occurrence: date },
        amount,
        liquidDelta: inflowLiquidDelta(acc, amount),
        protectedDelta: 0,
        netWorthDelta: amount,
        categoryId: 'income',
        certainty: inc.certainty,
      });
    }
  }

  // Recurring obligations (bills, subscriptions)
  for (const ob of data.obligations) {
    if (!ob.active) continue;
    const settled = opts.ignoreReconciliation ? new Set<string>() : settledOccurrences(tx, 'obligation', ob.id);
    const skipped = new Set(ob.skipped ?? []);
    const dates = occurrences(ob.schedule, since < start ? since : start, end);
    for (const occ of dates) {
      if (settled.has(occ) || skipped.has(occ)) continue;
      const overdue = occ < start;
      const date = overdue ? start : occ;
      const amount = ob.variable && mode === 'conservative' ? roundMinor(ob.amount * (1 + CONSERVATIVE_VARIABLE_UPLIFT)) : ob.amount;
      const acc = accounts.get(ob.accountId);
      events.push({
        id: `ob:${ob.id}:${occ}`,
        date,
        label: ob.name,
        kind: ob.kind === 'subscription' ? 'subscription' : 'bill',
        group: 'expense',
        source: { type: 'obligation', id: ob.id, occurrence: occ },
        amount,
        liquidDelta: outflowLiquidDelta(acc, amount),
        protectedDelta: 0,
        netWorthDelta: -amount,
        categoryId: ob.categoryId,
        essential: ob.essential,
        overdue,
        estimate: ob.variable,
      });
    }
  }

  // Debt payments
  const balances = accountBalances(data);
  for (const debt of data.debts) {
    const proj = opts.ignoreReconciliation
      ? projectDebt(debt, 0, { from: start, until: end, ignoreBalance: true })
      : projectDebtFromToday(debt, { accounts: data.accounts, balances, transactions: tx, today: start, overdueSince: since }, { until: end });
    const acc = accounts.get(debt.paymentAccountId);
    for (const p of proj.payments) {
      if (p.date > end) break;
      const date = p.date < start ? start : p.date;
      events.push({
        id: `debt:${debt.id}:${p.date}${p.extra ? ':x' : ''}`,
        date,
        label: debt.name,
        kind: 'debt',
        group: 'debt',
        source: { type: 'debt', id: debt.id, occurrence: p.date },
        amount: p.amount,
        liquidDelta: outflowLiquidDelta(acc, p.amount),
        protectedDelta: 0,
        netWorthDelta: p.interest != null ? -p.interest : 0,
        categoryId: 'debt',
        essential: true,
        overdue: p.date < start,
        interest: p.interest,
      });
    }
  }

  // Savings goal contributions
  for (const g of data.goals) {
    if (g.archived || !g.contribution || g.contribution.amount <= 0) continue;
    const settled = opts.ignoreReconciliation ? new Set<string>() : settledOccurrences(tx, 'goal', g.id);
    let remaining = Math.max(0, g.target - g.allocated);
    if (remaining <= 0) continue;
    const from = opts.ignoreReconciliation ? start : maxDate(start, addDays(g.allocatedAsOf, 1));
    const goalAcc = accounts.get(g.accountId);
    const sourceAcc = accounts.get(g.contribution.sourceAccountId ?? g.accountId);
    for (const date of occurrences(g.contribution.schedule, from, end)) {
      if (settled.has(date)) continue;
      if (remaining <= 0) break;
      const amount = Math.min(g.contribution.amount, remaining);
      remaining -= amount;
      const goalLiquid = goalAcc ? isLiquidAccount(goalAcc) : true;
      const sourceLiquid = sourceAcc ? isLiquidAccount(sourceAcc) : true;
      events.push({
        id: `goal:${g.id}:${date}`,
        date,
        label: `${g.name} contribution`,
        kind: 'savings',
        group: 'savings',
        source: { type: 'goal', id: g.id, occurrence: date },
        amount,
        liquidDelta: (goalLiquid ? amount : 0) - (sourceLiquid ? amount : 0),
        protectedDelta: goalLiquid ? amount : 0,
        netWorthDelta: 0,
        essential: g.isEmergencyFund,
      });
    }
  }

  // Scheduled one-off transactions
  if (!opts.ignoreReconciliation) {
    for (const t of tx) {
      if (t.status !== 'scheduled') continue;
      if (t.date > end || t.date < since) continue;
      const overdue = t.date < start;
      const date = overdue ? start : t.date;
      const from = accounts.get(t.accountId);
      const to = t.toAccountId ? accounts.get(t.toAccountId) : undefined;
      let liquidDelta = 0;
      let protectedDelta = 0;
      let netWorthDelta = 0;
      let group: EventGroup = 'oneTime';
      let kind: EventKind = 'scheduled';
      switch (t.type) {
        case 'income':
        case 'refund':
          liquidDelta = inflowLiquidDelta(from, t.amount);
          netWorthDelta = t.amount;
          group = 'income';
          kind = 'income';
          break;
        case 'expense':
          liquidDelta = outflowLiquidDelta(from, t.amount);
          netWorthDelta = -t.amount;
          break;
        case 'debt_payment':
          liquidDelta = outflowLiquidDelta(from, t.amount) + (to ? inflowLiquidDelta(to, t.amount) : 0);
          group = 'debt';
          kind = 'debt';
          break;
        case 'adjustment':
          liquidDelta = from && isLiquidAccount(from) ? t.amount : 0;
          netWorthDelta = t.amount;
          break;
        default: {
          // transfers, savings transfers and investment contributions move money between own accounts
          const fromLiquid = from ? isLiquidAccount(from) : false;
          const toLiquid = to ? isLiquidAccount(to) : false;
          liquidDelta = (toLiquid ? t.amount : 0) - (fromLiquid ? t.amount : 0);
          if (t.goalId && toLiquid) protectedDelta = t.amount;
          group = t.type === 'transfer' ? 'oneTime' : 'savings';
          kind = t.type === 'investment_contribution' ? 'investment' : t.type === 'savings_transfer' ? 'savings' : 'transfer';
        }
      }
      if (liquidDelta === 0 && protectedDelta === 0 && kind === 'transfer') continue;
      events.push({
        id: `tx:${t.id}`,
        date,
        label: t.description || 'Scheduled transaction',
        kind,
        group,
        source: { type: 'transaction', id: t.id, occurrence: t.date },
        amount: t.amount,
        liquidDelta,
        protectedDelta,
        netWorthDelta,
        categoryId: t.categoryId,
        essential: t.categoryId ? categories.get(t.categoryId)?.essential : undefined,
        overdue,
      });
    }
  }

  // Everyday spending assumption, one deduction per week (prorated for the first partial week)
  events.push(...everydayEvents(data, start, end));

  events.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return events;
}

export function everydayEvents(data: FinanceData, start: ISODate, end: ISODate): ForecastEvent[] {
  const out: ForecastEvent[] = [];
  const parts: { key: 'essential' | 'discretionary'; monthly: Minor; label: string }[] = [
    { key: 'essential', monthly: data.prefs.everydayEssential, label: 'Everyday essentials' },
    { key: 'discretionary', monthly: data.prefs.everydayDiscretionary, label: 'Everyday discretionary' },
  ];
  const wd = data.prefs.everydayWeekday ?? 1;
  let first = start;
  while (weekday(first) !== wd) first = addDays(first, 1);
  for (const p of parts) {
    if (!p.monthly || p.monthly <= 0) continue;
    const weekly = (p.monthly * 12) / 52;
    const leadDays = diffDays(first, start);
    if (leadDays > 0) {
      const amount = roundMinor((weekly * leadDays) / 7);
      if (amount > 0)
        out.push(makeEveryday(p.key, p.label, start, amount));
    }
    for (let d = first; d <= end; d = addDays(d, 7)) {
      out.push(makeEveryday(p.key, p.label, d, roundMinor(weekly)));
    }
  }
  return out;
}

function makeEveryday(key: 'essential' | 'discretionary', label: string, date: ISODate, amount: Minor): ForecastEvent {
  return {
    id: `every:${key}:${date}`,
    date,
    label,
    kind: 'everyday',
    group: 'expense',
    source: { type: 'everyday', id: key, occurrence: date },
    amount,
    liquidDelta: -amount,
    protectedDelta: 0,
    netWorthDelta: -amount,
    categoryId: null,
    essential: key === 'essential',
    estimate: true,
  };
}

// ─── Running a forecast ─────────────────────────────────────────────────────

export interface ForecastDay {
  date: ISODate;
  opening: Minor;
  inflow: Minor;
  outflow: Minor;
  net: Minor;
  closing: Minor;
  /** Lowest point of the day, assuming payments leave before money arrives. */
  low: Minor;
  protected: Minor;
  unallocated: Minor;
  /** closing − protected − reserve. */
  available: Minor;
  /** low − protected − reserve. */
  lowAvailable: Minor;
  eventIdx: number[];
  netWorthDelta: Minor;
}

export interface ForecastMonth {
  period: PeriodKey;
  start: ISODate;
  end: ISODate;
  opening: Minor;
  income: Minor;
  expenses: Minor;
  debt: Minor;
  savings: Minor;
  oneTime: Minor;
  net: Minor;
  closing: Minor;
  low: Minor;
  lowDate: ISODate;
  lowAvailable: Minor;
  fundingGap: Minor;
  status: 'ok' | 'reserve' | 'protected' | 'gap';
  byCategory: Record<string, Minor>;
  essential: Minor;
  discretionary: Minor;
}

export interface Threshold {
  /** Lowest value reached and its date. */
  min: Minor;
  minDate: ISODate;
  /** First date the value falls below zero, if any. */
  firstBreach: ISODate | null;
  breachDays: number;
  /** First date after the first breach when it is back at or above zero and stays there. */
  recovery: ISODate | null;
}

export interface ForecastMetrics {
  /** Liquid cash (funding gap when below 0). */
  liquid: Threshold;
  /** Liquid minus protected funds (dips into savings/emergency money when below 0). */
  unallocated: Threshold;
  /** Liquid minus protected minus reserve (reserve breach when below 0). */
  available: Threshold;
  endLiquid: Minor;
  endAvailable: Minor;
  totalIn: Minor;
  totalOut: Minor;
  maxGap: Minor;
  netWorthChange: Minor;
}

export interface ForecastResult {
  start: ISODate;
  end: ISODate;
  mode: ForecastMode;
  startingLiquid: Minor;
  startingProtected: Minor;
  reserve: Minor;
  events: ForecastEvent[];
  days: ForecastDay[];
  months: ForecastMonth[];
  metrics: ForecastMetrics;
  assumptions: string[];
}

export interface RunOptions {
  start: ISODate;
  end: ISODate;
  mode: ForecastMode;
  startingLiquid: Minor;
  startingProtected: Minor;
  reserve: Minor;
  monthStartDay?: number;
}

function threshold(values: { date: ISODate; v: Minor; close: Minor }[]): Threshold {
  let min = Infinity;
  let minDate = values[0]?.date ?? '';
  let firstBreach: ISODate | null = null;
  let breachDays = 0;
  let lastBreachIdx = -1;
  values.forEach((x, i) => {
    if (x.v < min) {
      min = x.v;
      minDate = x.date;
    }
    if (x.v < 0) {
      breachDays++;
      lastBreachIdx = i;
      if (!firstBreach) firstBreach = x.date;
    }
  });
  // Recovered on the last breach day if it closes at or above zero, otherwise the next day.
  let recovery: ISODate | null = null;
  if (firstBreach && lastBreachIdx >= 0) {
    if (values[lastBreachIdx].close >= 0) recovery = values[lastBreachIdx].date;
    else if (lastBreachIdx < values.length - 1) recovery = values[lastBreachIdx + 1].date;
  }
  return { min: Number.isFinite(min) ? min : 0, minDate, firstBreach, breachDays, recovery };
}

/** Deterministic day-by-day cash projection from a list of events. */
export function runForecast(events: ForecastEvent[], o: RunOptions): ForecastResult {
  const days: ForecastDay[] = [];
  let liquid = o.startingLiquid;
  let prot = o.startingProtected;
  let ei = 0;
  const sorted = events.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  while (ei < sorted.length && sorted[ei].date < o.start) ei++;
  for (let date = o.start; date <= o.end; date = addDays(date, 1)) {
    const opening = liquid;
    let inflow = 0;
    let outflow = 0;
    let nw = 0;
    const idx: number[] = [];
    while (ei < sorted.length && sorted[ei].date === date) {
      const e = sorted[ei];
      if (e.liquidDelta >= 0) inflow += e.liquidDelta;
      else outflow += -e.liquidDelta;
      prot += e.protectedDelta;
      nw += e.netWorthDelta;
      idx.push(ei);
      ei++;
    }
    liquid = opening + inflow - outflow;
    const low = opening - outflow;
    const protectedNow = Math.max(0, prot);
    days.push({
      date,
      opening,
      inflow,
      outflow,
      net: inflow - outflow,
      closing: liquid,
      low,
      protected: protectedNow,
      unallocated: liquid - protectedNow,
      available: liquid - protectedNow - o.reserve,
      lowAvailable: low - protectedNow - o.reserve,
      eventIdx: idx,
      netWorthDelta: nw,
    });
  }

  const months = summarizeMonths(sorted, days, o);
  const metrics: ForecastMetrics = {
    liquid: threshold(days.map((d) => ({ date: d.date, v: d.low, close: d.closing }))),
    unallocated: threshold(days.map((d) => ({ date: d.date, v: d.low - d.protected, close: d.unallocated }))),
    available: threshold(days.map((d) => ({ date: d.date, v: d.lowAvailable, close: d.available }))),
    endLiquid: days.length ? days[days.length - 1].closing : o.startingLiquid,
    endAvailable: days.length ? days[days.length - 1].available : o.startingLiquid - o.startingProtected - o.reserve,
    totalIn: days.reduce((s, d) => s + d.inflow, 0),
    totalOut: days.reduce((s, d) => s + d.outflow, 0),
    maxGap: Math.max(0, -Math.min(0, ...days.map((d) => d.low))),
    netWorthChange: days.reduce((s, d) => s + d.netWorthDelta, 0),
  };
  return {
    start: o.start,
    end: o.end,
    mode: o.mode,
    startingLiquid: o.startingLiquid,
    startingProtected: o.startingProtected,
    reserve: o.reserve,
    events: sorted,
    days,
    months,
    metrics,
    assumptions: [],
  };
}

function summarizeMonths(events: ForecastEvent[], days: ForecastDay[], o: RunOptions): ForecastMonth[] {
  const out: ForecastMonth[] = [];
  const startDay = o.monthStartDay ?? 1;
  let cur: ForecastMonth | null = null;
  for (const d of days) {
    const period = periodOf(d.date, startDay);
    if (!cur || cur.period !== period) {
      cur = {
        period,
        start: d.date,
        end: d.date,
        opening: d.opening,
        income: 0,
        expenses: 0,
        debt: 0,
        savings: 0,
        oneTime: 0,
        net: 0,
        closing: d.closing,
        low: d.low,
        lowDate: d.date,
        lowAvailable: d.lowAvailable,
        fundingGap: 0,
        status: 'ok',
        byCategory: {},
        essential: 0,
        discretionary: 0,
      };
      out.push(cur);
    }
    cur.end = d.date;
    cur.closing = d.closing;
    if (d.low < cur.low) {
      cur.low = d.low;
      cur.lowDate = d.date;
    }
    if (d.lowAvailable < cur.lowAvailable) cur.lowAvailable = d.lowAvailable;
    for (const i of d.eventIdx) {
      const e = events[i];
      const out = e.liquidDelta < 0 ? -e.liquidDelta : 0;
      const inn = e.liquidDelta > 0 ? e.liquidDelta : 0;
      switch (e.group) {
        case 'income':
          cur.income += inn - out;
          break;
        case 'expense':
          cur.expenses += out - inn;
          break;
        case 'debt':
          cur.debt += out - inn;
          break;
        case 'savings':
          cur.savings += e.amount;
          break;
        case 'oneTime':
          cur.oneTime += out - inn;
          break;
      }
      if (out > 0 && (e.group === 'expense' || e.group === 'oneTime' || e.group === 'debt')) {
        const cat = e.categoryId ?? (e.kind === 'everyday' ? (e.essential ? 'everyday_essential' : 'everyday_discretionary') : 'other');
        cur.byCategory[cat] = (cur.byCategory[cat] ?? 0) + out;
        if (e.essential) cur.essential += out;
        else cur.discretionary += out;
      }
    }
  }
  for (const m of out) {
    m.net = m.closing - m.opening;
    m.fundingGap = Math.max(0, -m.low);
    const protEnd = days.find((d) => d.date === m.lowDate)?.protected ?? 0;
    m.status = m.low < 0 ? 'gap' : m.low - protEnd < 0 ? 'protected' : m.lowAvailable < 0 ? 'reserve' : 'ok';
  }
  return out;
}

export function forecastAssumptions(data: FinanceData, mode: ForecastMode): string[] {
  const a: string[] = [
    'Starts from your current account balances. Past transactions are already in those balances and are not applied again.',
    'When money arrives and leaves on the same day, payments are assumed to leave first.',
    'Balances of your liquid accounts are pooled. Moving money between your own accounts is assumed to be possible.',
  ];
  if (mode === 'conservative')
    a.push(
      data.prefs.includeExpectedInConservative ? 'Includes confirmed and expected income; excludes uncertain income.' : 'Includes confirmed income only.',
      `Variable bills are assumed to be ${Math.round(CONSERVATIVE_VARIABLE_UPLIFT * 100)}% higher than their estimate.`,
    );
  else if (mode === 'base') a.push('Includes confirmed and expected income; excludes uncertain income.');
  else a.push('Includes all income, including uncertain income.');
  if (data.prefs.everydayEssential + data.prefs.everydayDiscretionary > 0)
    a.push('Everyday spending is an estimate, deducted weekly on the same weekday.');
  else a.push('No everyday spending estimate is set, so day-to-day purchases are not included.');
  if (data.debts.some((d) => d.interestModel === 'unknown')) a.push('Debts with unknown interest terms use the stated payments; no interest is invented.');
  if (data.accounts.some((a) => a.type === 'credit_card')) a.push('Future credit-card charges are counted on the day they are made.');
  a.push('Bills from the last 30 days that are not marked paid are treated as still due today.');
  a.push('No inflation, taxes, exchange-rate changes or investment returns are assumed.');
  return a;
}

/** Forecast from the user's data with today's balances. */
export function forecast(data: FinanceData, opts: ForecastOptions): ForecastResult {
  const events = buildEvents(data, opts);
  const pos = cashPosition(data);
  const result = runForecast(events, {
    start: opts.start,
    end: opts.end,
    mode: opts.mode,
    startingLiquid: opts.startingLiquid ?? pos.liquid,
    startingProtected: opts.startingProtected ?? pos.protected,
    reserve: data.prefs.minReserve,
    monthStartDay: data.prefs.monthStartDay,
  });
  result.assumptions = forecastAssumptions(data, opts.mode);
  return result;
}

export function startingPosition(data: FinanceData) {
  const balances = accountBalances(data);
  const prot = protectedByAccount(data, balances);
  return { balances, protectedByAccount: prot, position: cashPosition(data, balances) };
}
