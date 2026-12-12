import { addDays, addMonths, ISODate } from './dates';
import type { AccountType, Category, FinanceData, Preferences, Workspace } from './types';

export const SCHEMA_VERSION = 1;

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'housing', name: 'Housing', icon: 'home', essential: true, custom: false },
  { id: 'utilities', name: 'Utilities', icon: 'zap', essential: true, custom: false },
  { id: 'groceries', name: 'Groceries', icon: 'shopping-bag', essential: true, custom: false },
  { id: 'dining', name: 'Dining', icon: 'coffee', essential: false, custom: false },
  { id: 'transportation', name: 'Transportation', icon: 'navigation', essential: true, custom: false },
  { id: 'healthcare', name: 'Healthcare', icon: 'activity', essential: true, custom: false },
  { id: 'insurance', name: 'Insurance', icon: 'shield', essential: true, custom: false },
  { id: 'education', name: 'Education', icon: 'book-open', essential: true, custom: false },
  { id: 'entertainment', name: 'Entertainment', icon: 'film', essential: false, custom: false },
  { id: 'shopping', name: 'Shopping', icon: 'shopping-cart', essential: false, custom: false },
  { id: 'pets', name: 'Pets', icon: 'heart', essential: true, custom: false },
  { id: 'family', name: 'Family', icon: 'users', essential: true, custom: false },
  { id: 'travel', name: 'Travel', icon: 'map', essential: false, custom: false },
  { id: 'subscriptions', name: 'Subscriptions', icon: 'repeat', essential: false, custom: false },
  { id: 'taxes', name: 'Taxes', icon: 'file-text', essential: true, custom: false },
  { id: 'debt', name: 'Debt payments', icon: 'credit-card', essential: true, custom: false },
  { id: 'income', name: 'Income', icon: 'arrow-down-left', essential: false, custom: false },
  { id: 'other', name: 'Other', icon: 'more-horizontal', essential: false, custom: false },
];

export const DEFAULT_AFFORDABILITY = {
  comfortableEssentialMonths: 0.1,
  comfortableShareOfBaseline: 0.65,
  minHorizonMonths: 12,
};

export function defaultPreferences(today: ISODate): Preferences {
  return {
    currency: 'USD',
    numberFormat: 'comma_dot',
    dateFormat: 'MDY',
    monthStartDay: 1,
    minReserve: 0,
    horizon: '6m',
    forecastMode: 'base',
    includeExpectedInConservative: false,
    everydayEssential: 0,
    everydayDiscretionary: 0,
    everydayWeekday: 1,
    hideBalances: false,
    reduceTransparency: false,
    haptics: true,
    notifications: { bills: true, lowBalance: true, goals: true, daysBefore: 3 },
    emergencyTarget: { mode: 'months', months: 3, amount: 0 },
    trackingStart: today,
    affordability: { ...DEFAULT_AFFORDABILITY },
    onboarded: false,
    setupComplete: false,
  };
}

export function emptyData(workspace: Workspace, today: ISODate): FinanceData {
  return {
    schemaVersion: SCHEMA_VERSION,
    workspace,
    meta: { generatedOn: null, modified: false },
    prefs: defaultPreferences(today),
    accounts: [],
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    transactions: [],
    incomes: [],
    obligations: [],
    debts: [],
    goals: [],
    assets: [],
    budgets: [],
    simulations: [],
    scenarios: [],
    forecastSnapshots: [],
    netWorthSnapshots: [],
    dismissedAlerts: [],
  };
}

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  checking: 'Checking',
  savings: 'Savings',
  cash: 'Cash',
  wallet: 'Digital wallet',
  credit_card: 'Credit card',
  investment: 'Investment',
  other: 'Other',
};

export const ACCOUNT_TYPE_ICONS: Record<AccountType, string> = {
  checking: 'credit-card',
  savings: 'archive',
  cash: 'dollar-sign',
  wallet: 'smartphone',
  credit_card: 'credit-card',
  investment: 'trending-up',
  other: 'layers',
};

/** Sensible defaults for the liquid / net-worth flags of a new account. */
export function accountDefaults(type: AccountType): { includeInLiquid: boolean; includeInNetWorth: boolean } {
  switch (type) {
    case 'checking':
    case 'savings':
    case 'cash':
    case 'wallet':
      return { includeInLiquid: true, includeInNetWorth: true };
    case 'credit_card':
      return { includeInLiquid: false, includeInNetWorth: true };
    case 'investment':
      return { includeInLiquid: false, includeInNetWorth: true };
    default:
      return { includeInLiquid: false, includeInNetWorth: true };
  }
}

export const HORIZON_OPTIONS: { key: Preferences['horizon']; label: string; days: number; months: number }[] = [
  { key: '7d', label: '7 days', days: 7, months: 0.25 },
  { key: '30d', label: '30 days', days: 30, months: 1 },
  { key: '90d', label: '90 days', days: 90, months: 3 },
  { key: '6m', label: '6 months', days: 0, months: 6 },
  { key: '12m', label: '12 months', days: 0, months: 12 },
  { key: '24m', label: '24 months', days: 0, months: 24 },
];

export function horizonEnd(today: ISODate, key: Preferences['horizon']): ISODate {
  const h = HORIZON_OPTIONS.find((o) => o.key === key) ?? HORIZON_OPTIONS[3];
  return h.days ? addDays(today, h.days) : addMonths(today, h.months);
}
