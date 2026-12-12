/**
 * Money is stored as integer minor units (cents for USD) to avoid floating point errors.
 * All arithmetic on money must stay in integers; use `roundMinor` whenever a fractional
 * intermediate value (interest, percentages) is converted back to money.
 */
export type Minor = number;

export interface CurrencyInfo {
  code: string;
  symbol: string;
  name: string;
  minorDigits: number;
  symbolAfter?: boolean;
}

export const CURRENCIES: CurrencyInfo[] = [
  { code: 'USD', symbol: '$', name: 'US Dollar', minorDigits: 2 },
  { code: 'EUR', symbol: '€', name: 'Euro', minorDigits: 2 },
  { code: 'GBP', symbol: '£', name: 'British Pound', minorDigits: 2 },
  { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', minorDigits: 2 },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', minorDigits: 2 },
  { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', minorDigits: 2, symbolAfter: true },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', minorDigits: 0 },
  { code: 'TRY', symbol: '₺', name: 'Turkish Lira', minorDigits: 2 },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', minorDigits: 2 },
  { code: 'SEK', symbol: 'kr', name: 'Swedish Krona', minorDigits: 2, symbolAfter: true },
  { code: 'MXN', symbol: 'MX$', name: 'Mexican Peso', minorDigits: 2 },
  { code: 'BRL', symbol: 'R$', name: 'Brazilian Real', minorDigits: 2 },
];

export function currencyInfo(code: string): CurrencyInfo {
  return CURRENCIES.find((c) => c.code === code) ?? { code, symbol: code, name: code, minorDigits: 2, symbolAfter: true };
}

/** Round half away from zero. Used consistently for every money rounding step. */
export function roundMinor(value: number): Minor {
  if (!Number.isFinite(value)) return 0;
  const r = Math.round(Math.abs(value) + 1e-9);
  return value < 0 ? -r : r;
}

export function sum(values: Minor[]): Minor {
  let t = 0;
  for (const v of values) t += v;
  return t;
}

export function scale(minor: Minor, factor: number): Minor {
  return roundMinor(minor * factor);
}

export function minorFactor(currency: string): number {
  return 10 ** currencyInfo(currency).minorDigits;
}

/** Convert a major-unit number (e.g. 12.34) to minor units for the currency. */
export function toMinor(major: number, currency = 'USD'): Minor {
  return roundMinor(major * minorFactor(currency));
}

export function toMajor(minor: Minor, currency = 'USD'): number {
  return minor / minorFactor(currency);
}

/**
 * Parse user input ("1,234.56", "1234,5", "$ 99") into minor units.
 * Returns null when the input is not a valid amount. The last "." or "," followed by
 * 1-2 digits (or the currency's minor digits) is treated as the decimal separator.
 */
export function parseMoneyInput(input: string, currency = 'USD'): Minor | null {
  if (input == null) return null;
  let s = String(input).trim().replace(/[^\d.,-]/g, '');
  if (!s || s === '-' ) return null;
  const negative = s.startsWith('-');
  s = s.replace(/-/g, '');
  const digits = currencyInfo(currency).minorDigits;
  const m = s.match(/^(.*)[.,](\d{1,2})$/);
  let intPart = s;
  let frac = '';
  if (m && digits > 0) {
    intPart = m[1];
    frac = m[2];
  }
  intPart = intPart.replace(/[.,]/g, '');
  if (!/^\d*$/.test(intPart) || (intPart === '' && frac === '')) return null;
  const fracPadded = (frac + '00').slice(0, digits);
  const value = Number(intPart || '0') * 10 ** digits + Number(fracPadded || '0');
  if (!Number.isFinite(value)) return null;
  return negative ? -value : value;
}

export type NumberFormatStyle = 'comma_dot' | 'dot_comma' | 'space_comma' | 'apostrophe_dot';

export const NUMBER_FORMATS: { key: NumberFormatStyle; label: string }[] = [
  { key: 'comma_dot', label: '1,234.56' },
  { key: 'dot_comma', label: '1.234,56' },
  { key: 'space_comma', label: '1 234,56' },
  { key: 'apostrophe_dot', label: "1'234.56" },
];

function separators(style: NumberFormatStyle): { group: string; decimal: string } {
  switch (style) {
    case 'dot_comma':
      return { group: '.', decimal: ',' };
    case 'space_comma':
      return { group: ' ', decimal: ',' };
    case 'apostrophe_dot':
      return { group: '’', decimal: '.' };
    default:
      return { group: ',', decimal: '.' };
  }
}

export interface FormatOptions {
  currency?: string;
  style?: NumberFormatStyle;
  /** Show cents. Defaults to true. */
  cents?: boolean;
  /** Always prefix + for positive values. */
  sign?: boolean;
  /** Compact notation (12.4k, 1.2M) for charts. */
  compact?: boolean;
  /** Omit the currency symbol. */
  bare?: boolean;
}

export function formatNumber(value: number, decimals: number, style: NumberFormatStyle = 'comma_dot'): string {
  const { group, decimal } = separators(style);
  const fixed = Math.abs(value).toFixed(decimals);
  const [i, f] = fixed.split('.');
  const grouped = i.replace(/\B(?=(\d{3})+(?!\d))/g, group);
  return (value < 0 ? '-' : '') + grouped + (f ? decimal + f : '');
}

export function formatMoney(minor: Minor, opts: FormatOptions = {}): string {
  const currency = opts.currency ?? 'USD';
  const info = currencyInfo(currency);
  const style = opts.style ?? 'comma_dot';
  const major = Math.abs(minor) / 10 ** info.minorDigits;
  let body: string;
  if (opts.compact && major >= 1000) {
    const units: [number, string][] = [
      [1e9, 'B'],
      [1e6, 'M'],
      [1e3, 'k'],
    ];
    const [div, suffix] = units.find(([d]) => major >= d)!;
    const v = major / div;
    body = formatNumber(v, v >= 100 ? 0 : 1, style).replace(/[.,]0$/, '') + suffix;
  } else {
    const showCents = (opts.cents ?? true) && info.minorDigits > 0 && !opts.compact;
    body = formatNumber(major, showCents ? info.minorDigits : 0, style);
  }
  const signStr = minor < 0 ? '−' : opts.sign && minor > 0 ? '+' : '';
  if (opts.bare) return signStr + body;
  return info.symbolAfter ? `${signStr}${body} ${info.symbol}` : `${signStr}${info.symbol}${body}`;
}

export function formatPercent(ratio: number, decimals = 0): string {
  if (!Number.isFinite(ratio)) return '—';
  return `${(ratio * 100).toFixed(decimals)}%`;
}

/**
 * Split a total into `count` parts that sum exactly to the total. Any remainder cents
 * are added one by one to the earliest parts (e.g. 100.00 / 3 = 33.34, 33.33, 33.33).
 */
export function splitEvenly(total: Minor, count: number): Minor[] {
  if (count <= 0) return [];
  const sign = total < 0 ? -1 : 1;
  const abs = Math.abs(total);
  const base = Math.floor(abs / count);
  let remainder = abs - base * count;
  const parts: Minor[] = [];
  for (let i = 0; i < count; i++) {
    const extra = remainder > 0 ? 1 : 0;
    remainder -= extra;
    parts.push(sign * (base + extra));
  }
  return parts;
}
