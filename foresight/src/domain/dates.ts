/**
 * Calendar dates are plain ISO strings (YYYY-MM-DD) with no time or time zone.
 * All arithmetic goes through UTC so daylight saving changes never shift a date.
 */
export type ISODate = string;
/** A financial period key: YYYY-MM, naming the month in which the period starts. */
export type PeriodKey = string;

const DAY_MS = 86_400_000;

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function makeDate(y: number, m: number, d: number): ISODate {
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

export function parts(date: ISODate): { y: number; m: number; d: number } {
  const [y, m, d] = date.split('-').map(Number);
  return { y, m, d };
}

export function isValidDate(date: unknown): date is ISODate {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const { y, m, d } = parts(date);
  return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m);
}

export function isLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

export function daysInMonth(y: number, m: number): number {
  return [31, isLeapYear(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
}

function toUTC(date: ISODate): number {
  const { y, m, d } = parts(date);
  return Date.UTC(y, m - 1, d);
}

function fromUTC(ms: number): ISODate {
  const dt = new Date(ms);
  return makeDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

/** Today's date in the device's local calendar. */
export function localToday(now: Date = new Date()): ISODate {
  return makeDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function addDays(date: ISODate, days: number): ISODate {
  return fromUTC(toUTC(date) + days * DAY_MS);
}

export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((toUTC(a) - toUTC(b)) / DAY_MS);
}

/** Day of week, 0 = Sunday … 6 = Saturday. */
export function weekday(date: ISODate): number {
  return new Date(toUTC(date)).getUTCDay();
}

/**
 * Add months while keeping the intended day of month. When the target month is shorter,
 * the date is clamped to its last day (Jan 31 + 1 month = Feb 28/29).
 */
export function addMonths(date: ISODate, months: number, anchorDay?: number): ISODate {
  const { y, m, d } = parts(date);
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  const day = Math.min(anchorDay ?? d, daysInMonth(ny, nm));
  return makeDate(ny, nm, day);
}

export function addYears(date: ISODate, years: number, anchorDay?: number): ISODate {
  return addMonths(date, years * 12, anchorDay);
}

export function minDate(a: ISODate, b: ISODate): ISODate {
  return a <= b ? a : b;
}
export function maxDate(a: ISODate, b: ISODate): ISODate {
  return a >= b ? a : b;
}

export function startOfMonth(date: ISODate): ISODate {
  const { y, m } = parts(date);
  return makeDate(y, m, 1);
}

export function endOfMonth(date: ISODate): ISODate {
  const { y, m } = parts(date);
  return makeDate(y, m, daysInMonth(y, m));
}

export function monthKey(date: ISODate): PeriodKey {
  return date.slice(0, 7);
}

export function addMonthKey(key: PeriodKey, n: number): PeriodKey {
  return addMonths(`${key}-01`, n).slice(0, 7);
}

/**
 * Financial periods start on `startDay` (1–28). With startDay 25, the period "2026-03"
 * runs from 25 Mar to 24 Apr. With startDay 1 periods are calendar months.
 */
export function periodOf(date: ISODate, startDay = 1): PeriodKey {
  const { y, m, d } = parts(date);
  if (startDay <= 1 || d >= startDay) return makeDate(y, m, 1).slice(0, 7);
  return addMonths(makeDate(y, m, 1), -1).slice(0, 7);
}

export function periodRange(key: PeriodKey, startDay = 1): { start: ISODate; end: ISODate } {
  const sd = Math.max(1, Math.min(28, startDay));
  const start = `${key}-${pad2(sd)}`;
  const end = addDays(addMonths(start, 1), -1);
  return { start, end };
}

export function eachDay(start: ISODate, end: ISODate): ISODate[] {
  const out: ISODate[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(d);
  return out;
}

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export type DateFormatStyle = 'MDY' | 'DMY' | 'YMD';

export const DATE_FORMATS: { key: DateFormatStyle; label: string }[] = [
  { key: 'MDY', label: 'Mar 14, 2027' },
  { key: 'DMY', label: '14 Mar 2027' },
  { key: 'YMD', label: '2027-03-14' },
];

export function formatDate(date: ISODate, style: DateFormatStyle = 'MDY', opts: { year?: boolean; weekday?: boolean } = {}): string {
  if (!isValidDate(date)) return '—';
  const { y, m, d } = parts(date);
  const showYear = opts.year ?? true;
  if (style === 'YMD') return showYear ? date : date.slice(5);
  const wd = opts.weekday ? `${WEEKDAYS_SHORT[weekday(date)]}, ` : '';
  if (style === 'DMY') return `${wd}${d} ${MONTHS_SHORT[m - 1]}${showYear ? ` ${y}` : ''}`;
  return `${wd}${MONTHS_SHORT[m - 1]} ${d}${showYear ? `, ${y}` : ''}`;
}

export function formatShortDate(date: ISODate, style: DateFormatStyle = 'MDY'): string {
  return formatDate(date, style, { year: false });
}

export function monthLabel(key: PeriodKey, long = false): string {
  const [y, m] = key.split('-').map(Number);
  return long ? `${MONTHS_LONG[m - 1]} ${y}` : `${MONTHS_SHORT[m - 1]} ${String(y).slice(2)}`;
}

export function monthName(m: number, long = false): string {
  return long ? MONTHS_LONG[m - 1] : MONTHS_SHORT[m - 1];
}

export function weekdayName(i: number, long = false): string {
  return long ? WEEKDAYS_LONG[i] : WEEKDAYS_SHORT[i];
}

/** Human relative description ("today", "in 3 days", "2 days ago"). */
export function relativeDays(date: ISODate, today: ISODate): string {
  const n = diffDays(date, today);
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n === -1) return 'yesterday';
  if (n > 0) return n < 45 ? `in ${n} days` : `in ${Math.round(n / 30.4)} months`;
  return -n < 45 ? `${-n} days ago` : `${Math.round(-n / 30.4)} months ago`;
}

export function monthsBetween(a: ISODate, b: ISODate): number {
  return diffDays(b, a) / 30.4375;
}

export function toDateObject(date: ISODate): Date {
  const { y, m, d } = parts(date);
  return new Date(y, m - 1, d, 12, 0, 0);
}

export function fromDateObject(dt: Date): ISODate {
  return makeDate(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
}
