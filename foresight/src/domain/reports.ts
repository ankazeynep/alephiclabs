import { cashPosition, liquidBalanceOn, netWorth } from './balances';
import { addMonths, ISODate, PeriodKey, periodOf, periodRange } from './dates';
import { forecast, ForecastResult } from './forecast';
import { Minor } from './money';
import { periodActuals, PeriodActuals, recentPeriods } from './planning';
import type { FinanceData, ForecastSnapshot, NetWorthSnapshot } from './types';
import { newId, nowStamp } from './ids';

export function actualsSeries(data: FinanceData, today: ISODate, months: number, includeCurrent = true): PeriodActuals[] {
  return recentPeriods(today, months, data.prefs.monthStartDay, includeCurrent).map((p) => periodActuals(data, p));
}

/** Months with any recorded activity (used to avoid charting empty history). */
export function hasHistory(series: PeriodActuals[]): boolean {
  return series.some((s) => s.income || s.spending || s.debtPayments);
}

export function averageSpending(series: PeriodActuals[]): Minor {
  const full = series.filter((s) => s.spending > 0);
  return full.length ? Math.round(full.reduce((s, x) => s + x.spending, 0) / full.length) : 0;
}

// ─── Forecast snapshots ─────────────────────────────────────────────────────

export function snapshotFromForecast(f: ForecastResult, automatic: boolean, data: FinanceData): ForecastSnapshot {
  return {
    id: newId('fs_'),
    createdAt: nowStamp(),
    startDate: f.start,
    mode: f.mode,
    startingLiquid: f.startingLiquid,
    automatic,
    months: f.months.map((m) => ({ period: m.period, income: m.income, expenses: m.expenses + m.oneTime, debt: m.debt, savings: m.savings, closing: m.closing, low: m.low, byCategory: m.byCategory })),
    plannedPurchases: data.simulations
      .filter((s) => s.committedAt && s.input.price)
      .map((s) => ({ id: s.id, name: s.name, date: s.input.date, amount: s.input.price ?? 0 })),
  };
}

/** One automatic snapshot per financial period, taken the first time the app opens in it. */
export function needsAutoSnapshot(data: FinanceData, today: ISODate): boolean {
  const period = periodOf(today, data.prefs.monthStartDay);
  return !data.forecastSnapshots.some((s) => s.automatic && periodOf(s.startDate, data.prefs.monthStartDay) === period);
}

export function takeSnapshot(data: FinanceData, today: ISODate, automatic: boolean): ForecastSnapshot {
  const f = forecast(data, { start: today, end: addMonths(today, 12), mode: 'base' });
  return snapshotFromForecast(f, automatic, data);
}

export function needsNetWorthSnapshot(data: FinanceData, today: ISODate): boolean {
  const key = today.slice(0, 7);
  return !data.netWorthSnapshots.some((s) => s.date.slice(0, 7) === key);
}

export function netWorthSnapshot(data: FinanceData, today: ISODate): NetWorthSnapshot {
  const nw = netWorth(data);
  return { id: newId('nw_'), date: today, assets: nw.assets, liabilities: nw.liabilities, liquid: cashPosition(data).liquid };
}

// ─── Actual vs forecast ─────────────────────────────────────────────────────

export interface VarianceRow {
  label: string;
  forecast: Minor;
  actual: Minor;
  variance: Minor;
  /** Null when the forecast is zero (percentage not meaningful). */
  percent: number | null;
  /** Positive variance is good for income/balance, bad for spending. */
  goodWhen: 'higher' | 'lower';
}

export interface PeriodComparison {
  period: PeriodKey;
  snapshot: ForecastSnapshot;
  rows: VarianceRow[];
  categories: { categoryId: string; forecast: Minor; actual: Minor; variance: Minor }[];
  complete: boolean;
  purchases: { name: string; date: ISODate; amount: Minor; status: 'recorded' | 'not_recorded' | 'upcoming' }[];
}

function row(label: string, forecast: Minor, actual: Minor, goodWhen: 'higher' | 'lower'): VarianceRow {
  return { label, forecast, actual, variance: actual - forecast, percent: forecast !== 0 ? (actual - forecast) / Math.abs(forecast) : null, goodWhen };
}

/**
 * Compare each past (or current) period with the earliest snapshot that forecast it. Snapshots
 * are never rewritten, so later edits to assumptions do not change what was predicted.
 */
export function actualVsForecast(data: FinanceData, today: ISODate): PeriodComparison[] {
  const out: PeriodComparison[] = [];
  const startDay = data.prefs.monthStartDay;
  const current = periodOf(today, startDay);
  const snaps = data.forecastSnapshots.slice().sort((a, b) => (a.startDate < b.startDate ? -1 : 1));
  const periods = new Set<PeriodKey>();
  for (const s of snaps) for (const m of s.months) if (m.period <= current) periods.add(m.period);
  for (const period of [...periods].sort().reverse()) {
    // the snapshot taken at or before the period started, else the earliest one covering it
    const { start, end } = periodRange(period, startDay);
    const covering = snaps.filter((s) => s.months.some((m) => m.period === period));
    const snap = covering.filter((s) => s.startDate <= start).pop() ?? covering[0];
    if (!snap) continue;
    const fm = snap.months.find((m) => m.period === period)!;
    const act = periodActuals(data, period);
    const complete = end < today;
    const closingActual = complete ? liquidBalanceOn(end, data) : 0;
    const rows = [
      row('Income', fm.income, act.income, 'higher'),
      row('Spending', fm.expenses, act.spending, 'lower'),
      row('Debt payments', fm.debt, act.debtPayments, 'lower'),
      row('Savings', fm.savings, act.savings + act.investments, 'higher'),
    ];
    // Closing cash is only comparable once the period has ended.
    if (complete) rows.push(row('Closing cash', fm.closing, closingActual, 'higher'));
    // Everyday spending is forecast as two lump sums, so actual spending in a category the
    // forecast did not plan explicitly is compared against the matching everyday bucket.
    const actualByKey: Record<string, Minor> = {};
    for (const [c, v] of Object.entries(act.byCategory)) {
      let key = c;
      if (fm.byCategory[c] === undefined) {
        const essential = data.categories.find((x) => x.id === c)?.essential ?? false;
        key = essential ? 'everyday_essential' : 'everyday_discretionary';
      }
      actualByKey[key] = (actualByKey[key] ?? 0) + v;
    }
    const cats = new Set([...Object.keys(fm.byCategory), ...Object.keys(actualByKey)]);
    const categories = [...cats]
      .filter((c) => c !== 'debt')
      .map((c) => ({ categoryId: c, forecast: fm.byCategory[c] ?? 0, actual: actualByKey[c] ?? 0, variance: (actualByKey[c] ?? 0) - (fm.byCategory[c] ?? 0) }))
      .sort((a, b) => Math.abs(b.variance) - Math.abs(a.variance));
    const purchases = (snap.plannedPurchases ?? [])
      .filter((p) => p.date >= start && p.date <= end)
      .map((p) => ({
        name: p.name,
        date: p.date,
        amount: p.amount,
        status: (p.date > today ? 'upcoming' : data.transactions.some((t) => t.link?.kind === 'simulation' && t.link.sourceId === p.id && t.status === 'completed') ? 'recorded' : 'not_recorded') as 'recorded' | 'not_recorded' | 'upcoming',
      }));
    out.push({ period, snapshot: snap, rows, categories, complete, purchases });
  }
  return out;
}

export interface NetWorthPoint {
  date: ISODate;
  netWorth: Minor;
  assets: Minor;
  liabilities: Minor;
  current?: boolean;
}

export function netWorthHistory(data: FinanceData, today: ISODate): NetWorthPoint[] {
  const list: NetWorthPoint[] = data.netWorthSnapshots
    .slice()
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .filter((s) => s.date.slice(0, 7) !== today.slice(0, 7))
    .map((s) => ({ date: s.date, netWorth: s.assets - s.liabilities, assets: s.assets, liabilities: s.liabilities }));
  const nw = netWorth(data);
  list.push({ date: today, netWorth: nw.netWorth, assets: nw.assets, liabilities: nw.liabilities, current: true });
  return list;
}
