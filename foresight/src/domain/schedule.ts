import { addDays, addMonths, daysInMonth, diffDays, ISODate, makeDate, parts } from './dates';

export type Frequency =
  | 'once'
  | 'weekly'
  | 'biweekly'
  | 'twice_monthly'
  | 'monthly'
  | 'quarterly'
  | 'semiannually'
  | 'annually'
  | 'custom';

export type CustomUnit = 'day' | 'week' | 'month' | 'year';

/**
 * A recurrence rule.
 *
 * - `start` is the first occurrence and the anchor for every later one.
 * - Monthly, quarterly, semiannual and annual rules keep the anchor's day of month. In a shorter
 *   month the occurrence moves to the month's last day and returns to the anchor day afterwards
 *   (31 Jan → 28/29 Feb → 31 Mar). Leap days anchored on 29 Feb fall on 28 Feb in common years.
 * - `twice_monthly` uses `daysOfMonth` (default 1st and 15th); a day past the month's end is
 *   clamped to the last day.
 * - `custom` repeats every `interval` `unit`s, or, when `dates` is set, uses exactly those dates.
 * - No business-day adjustment is applied: a payment on a weekend stays on that date.
 */
export interface Schedule {
  frequency: Frequency;
  start: ISODate;
  end?: ISODate | null;
  daysOfMonth?: number[];
  interval?: number;
  unit?: CustomUnit;
  dates?: ISODate[];
}

export const FREQUENCY_LABELS: Record<Frequency, string> = {
  once: 'One time',
  weekly: 'Weekly',
  biweekly: 'Every 2 weeks',
  twice_monthly: 'Twice a month',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  semiannually: 'Every 6 months',
  annually: 'Yearly',
  custom: 'Custom',
};

/** Approximate occurrences per year, used only for averages (never for scheduling). */
export function occurrencesPerYear(s: Schedule): number {
  switch (s.frequency) {
    case 'once':
      return 0;
    case 'weekly':
      return 52;
    case 'biweekly':
      return 26;
    case 'twice_monthly':
      return 24;
    case 'monthly':
      return 12;
    case 'quarterly':
      return 4;
    case 'semiannually':
      return 2;
    case 'annually':
      return 1;
    case 'custom': {
      if (s.dates?.length) return 0;
      const n = Math.max(1, s.interval ?? 1);
      switch (s.unit ?? 'month') {
        case 'day':
          return 365.25 / n;
        case 'week':
          return 52.18 / n;
        case 'month':
          return 12 / n;
        case 'year':
          return 1 / n;
      }
    }
  }
  return 0;
}

/** Average monthly equivalent of an amount paid on this schedule. */
export function monthlyEquivalent(amount: number, s: Schedule): number {
  return (amount * occurrencesPerYear(s)) / 12;
}

function monthStep(s: Schedule): number {
  switch (s.frequency) {
    case 'monthly':
      return 1;
    case 'quarterly':
      return 3;
    case 'semiannually':
      return 6;
    case 'annually':
      return 12;
    case 'custom':
      if (s.unit === 'month') return Math.max(1, s.interval ?? 1);
      if (s.unit === 'year') return 12 * Math.max(1, s.interval ?? 1);
      return 0;
    default:
      return 0;
  }
}

function dayStep(s: Schedule): number {
  switch (s.frequency) {
    case 'weekly':
      return 7;
    case 'biweekly':
      return 14;
    case 'custom':
      if (s.unit === 'day') return Math.max(1, s.interval ?? 1);
      if (s.unit === 'week') return 7 * Math.max(1, s.interval ?? 1);
      return 0;
    default:
      return 0;
  }
}

const MAX_OCCURRENCES = 5000;

/**
 * All occurrence dates of a schedule that fall within [from, to] (inclusive).
 */
export function occurrences(s: Schedule, from: ISODate, to: ISODate): ISODate[] {
  if (!s || !s.start || to < from) return [];
  const last = s.end && s.end < to ? s.end : to;
  if (last < from) return [];
  const out: ISODate[] = [];
  const push = (d: ISODate) => {
    if (d >= from && d <= last && d >= s.start) out.push(d);
  };

  if (s.frequency === 'once') {
    push(s.start);
    return out;
  }
  if (s.frequency === 'custom' && s.dates && s.dates.length) {
    [...s.dates].sort().forEach(push);
    return out;
  }
  if (s.frequency === 'twice_monthly') {
    const days = (s.daysOfMonth && s.daysOfMonth.length ? s.daysOfMonth : [1, 15]).slice().sort((a, b) => a - b);
    let { y, m } = parts(s.start);
    for (let i = 0; i < MAX_OCCURRENCES; i++) {
      const monthStart = makeDate(y, m, 1);
      if (monthStart > last) break;
      for (const day of days) push(makeDate(y, m, Math.min(day, daysInMonth(y, m))));
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
    }
    return out;
  }
  const mStep = monthStep(s);
  if (mStep > 0) {
    const anchorDay = parts(s.start).d;
    // Jump close to `from` so long-running schedules stay cheap.
    let k = 0;
    if (from > s.start) {
      const { y: fy, m: fm } = parts(from);
      const { y: sy, m: sm } = parts(s.start);
      const monthsApart = (fy - sy) * 12 + (fm - sm);
      k = Math.max(0, Math.floor(monthsApart / mStep) - 1);
    }
    for (let i = 0; i < MAX_OCCURRENCES; i++, k++) {
      const d = addMonths(s.start, k * mStep, anchorDay);
      if (d > last) break;
      push(d);
    }
    return out;
  }
  const dStep = dayStep(s);
  if (dStep > 0) {
    let k = from > s.start ? Math.max(0, Math.floor(diffDays(from, s.start) / dStep)) : 0;
    for (let i = 0; i < MAX_OCCURRENCES; i++, k++) {
      const d = addDays(s.start, k * dStep);
      if (d > last) break;
      push(d);
    }
    return out;
  }
  return out;
}

/** The first occurrence on or after `from`, searching up to ~6 years ahead. */
export function nextOccurrence(s: Schedule, from: ISODate): ISODate | null {
  const list = occurrences(s, from, addDays(from, 366 * 6));
  return list[0] ?? null;
}

/** The last occurrence strictly before `before`, within ~6 years. */
export function previousOccurrence(s: Schedule, before: ISODate): ISODate | null {
  const list = occurrences(s, addDays(before, -366 * 6), addDays(before, -1));
  return list.length ? list[list.length - 1] : null;
}

export function describeSchedule(s: Schedule): string {
  if (s.frequency === 'custom') {
    if (s.dates?.length) return `${s.dates.length} set dates`;
    const n = Math.max(1, s.interval ?? 1);
    const unit = s.unit ?? 'month';
    return n === 1 ? `Every ${unit}` : `Every ${n} ${unit}s`;
  }
  if (s.frequency === 'twice_monthly') {
    const days = s.daysOfMonth?.length ? s.daysOfMonth : [1, 15];
    return `Twice a month (${days.map(ordinal).join(' & ')})`;
  }
  return FREQUENCY_LABELS[s.frequency];
}

export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

/** Periods per year for interest calculation on installment schedules. */
export function periodsPerYear(s: Schedule): number {
  const n = occurrencesPerYear(s);
  return n > 0 ? n : 12;
}
