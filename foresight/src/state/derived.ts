import { useMemo } from 'react';
import { accountBalances, cashPosition, netWorth } from '../domain/balances';
import { addMonths, formatDate, formatShortDate, ISODate, monthLabel } from '../domain/dates';
import { horizonEnd } from '../domain/defaults';
import { forecast, ForecastResult } from '../domain/forecast';
import { financialHealth, generateAlerts } from '../domain/health';
import { formatMoney, FormatOptions, Minor } from '../domain/money';
import { monthlyIncomeEstimate, monthlyObligations, upcomingItems } from '../domain/planning';
import type { FinanceData, ForecastMode, HorizonKey } from '../domain/types';
import { useApp, useData } from './store';

/**
 * Memoised derived values. Every mutation replaces the dataset object, so caching on the
 * object identity means each calculation runs once per change and every screen reads the
 * same numbers.
 */
const cache = new WeakMap<FinanceData, Map<string, unknown>>();

export function memo<T>(data: FinanceData, key: string, fn: () => T): T {
  let m = cache.get(data);
  if (!m) {
    m = new Map();
    cache.set(data, m);
  }
  if (m.has(key)) return m.get(key) as T;
  const v = fn();
  m.set(key, v);
  return v;
}

export function getForecast(data: FinanceData, today: ISODate, end: ISODate, mode: ForecastMode): ForecastResult {
  return memo(data, `fc:${today}:${end}:${mode}`, () => forecast(data, { start: today, end, mode }));
}

export function useToday(): ISODate {
  return useApp((s) => s.today);
}

export function useBalances() {
  const data = useData();
  return memo(data, 'balances', () => accountBalances(data));
}

export function usePosition() {
  const data = useData();
  return memo(data, 'position', () => cashPosition(data));
}

export function useNetWorth() {
  const data = useData();
  return memo(data, 'networth', () => netWorth(data));
}

export function useForecast(opts: { horizon?: HorizonKey; months?: number; mode?: ForecastMode; end?: ISODate } = {}) {
  const data = useData();
  const today = useToday();
  const end = opts.end ?? (opts.months ? addMonths(today, opts.months) : horizonEnd(today, opts.horizon ?? data.prefs.horizon));
  const mode = opts.mode ?? data.prefs.forecastMode;
  return getForecast(data, today, end, mode);
}

export function useAlerts() {
  const data = useData();
  const today = useToday();
  return memo(data, `alerts:${today}`, () => generateAlerts(data, today, getForecast(data, today, addMonths(today, 6), data.prefs.forecastMode)));
}

export function useHealth() {
  const data = useData();
  const today = useToday();
  return memo(data, `health:${today}`, () => financialHealth(data, today, getForecast(data, today, addMonths(today, 6), 'base')));
}

export function useUpcoming(days = 30, includeIncome = false) {
  const data = useData();
  const today = useToday();
  return memo(data, `upcoming:${today}:${days}:${includeIncome}`, () => upcomingItems(data, today, days, { includeIncome }));
}

export function useMonthlySummary() {
  const data = useData();
  return memo(data, 'monthly', () => ({ income: monthlyIncomeEstimate(data, 'expected'), confirmedIncome: monthlyIncomeEstimate(data, 'confirmed'), ...monthlyObligations(data) }));
}

const MASK = '••••';

export interface Formatter {
  money: (m: Minor, opts?: FormatOptions & { always?: boolean }) => string;
  date: (d: ISODate, opts?: { year?: boolean; weekday?: boolean }) => string;
  short: (d: ISODate) => string;
  month: (key: string, long?: boolean) => string;
  hidden: boolean;
  currency: string;
}

/** Formatting that follows the user's currency, number/date formats and privacy toggle. */
export function useFormat(): Formatter {
  const data = useApp((s) => s.data);
  const prefs = data?.prefs;
  return useMemo(() => {
    const currency = prefs?.currency ?? 'USD';
    const style = prefs?.numberFormat ?? 'comma_dot';
    const dateStyle = prefs?.dateFormat ?? 'MDY';
    const hidden = !!prefs?.hideBalances;
    return {
      currency,
      hidden,
      money: (m, o = {}) => (hidden && !o.always ? MASK : formatMoney(m, { currency, style, ...o })),
      date: (d, o) => formatDate(d, dateStyle, o),
      short: (d) => formatShortDate(d, dateStyle),
      month: (k, long) => monthLabel(k, long),
    };
  }, [prefs?.currency, prefs?.numberFormat, prefs?.dateFormat, prefs?.hideBalances]);
}
