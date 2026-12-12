import type { Transaction, TransactionType } from '../domain/types';

export const TXN_LABELS: Record<TransactionType, string> = {
  income: 'Income',
  expense: 'Expense',
  transfer: 'Transfer',
  refund: 'Refund',
  debt_payment: 'Debt payment',
  savings_transfer: 'Savings transfer',
  investment_contribution: 'Investment',
  adjustment: 'Balance adjustment',
};

/** Signed display amount for a transaction relative to the user's money (in +, out −, moves neutral). */
export function txnSign(t: Transaction): 1 | -1 | 0 {
  if (t.type === 'income' || t.type === 'refund') return 1;
  if (t.type === 'expense') return -1;
  if (t.type === 'debt_payment') return t.toAccountId ? 0 : -1;
  if (t.type === 'adjustment') return t.amount >= 0 ? 1 : -1;
  return 0;
}

export const MODE_LABELS = { conservative: 'Conservative', base: 'Base', optimistic: 'Optimistic' } as const;
export const MODE_HINTS = {
  conservative: 'Confirmed income only, variable bills 10% higher.',
  base: 'Confirmed and expected income.',
  optimistic: 'All income, including uncertain.',
} as const;

export const DEBT_LABELS = {
  credit_card: 'Credit card',
  personal_loan: 'Personal loan',
  student_loan: 'Student loan',
  vehicle_loan: 'Vehicle loan',
  mortgage: 'Mortgage',
  bnpl: 'Buy now, pay later',
  installment: 'Installment plan',
  informal: 'Informal loan',
  other: 'Other',
} as const;

export const ASSET_LABELS = {
  cash: 'Cash',
  savings: 'Savings',
  stocks: 'Stocks',
  etfs: 'ETFs',
  bonds: 'Bonds',
  retirement: 'Retirement',
  crypto: 'Crypto',
  real_estate: 'Real estate',
  vehicle: 'Vehicle',
  other: 'Other',
} as const;
