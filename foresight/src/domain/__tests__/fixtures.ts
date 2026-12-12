import { emptyData } from '../defaults';
import type { Account, Debt, FinanceData, IncomeSource, RecurringObligation, SavingsGoal, Transaction } from '../types';

export const TODAY = '2027-03-10';
const STAMP = '2027-03-10T00:00:00.000Z';

export function data(overrides: Partial<FinanceData> = {}): FinanceData {
  const d = emptyData('personal', TODAY);
  d.prefs.trackingStart = TODAY;
  return { ...d, ...overrides, prefs: { ...d.prefs, ...(overrides.prefs ?? {}) } };
}

export function account(id: string, balance: number, extra: Partial<Account> = {}): Account {
  const type = extra.type ?? 'checking';
  return {
    id,
    name: id,
    type,
    currency: 'USD',
    openingBalance: balance,
    openingDate: TODAY,
    openingSetAt: STAMP,
    includeInLiquid: type !== 'credit_card' && type !== 'investment',
    includeInNetWorth: true,
    earmarked: false,
    createdAt: STAMP,
    updatedAt: STAMP,
    ...extra,
  };
}

export function income(id: string, amount: number, start: string, extra: Partial<IncomeSource> = {}): IncomeSource {
  return {
    id,
    name: id,
    type: 'salary',
    amount,
    accountId: 'chk',
    schedule: { frequency: 'monthly', start },
    certainty: 'confirmed',
    active: true,
    changes: [],
    createdAt: STAMP,
    updatedAt: STAMP,
    ...extra,
  };
}

export function bill(id: string, amount: number, start: string, extra: Partial<RecurringObligation> = {}): RecurringObligation {
  return {
    id,
    name: id,
    kind: 'bill',
    amount,
    categoryId: 'housing',
    accountId: 'chk',
    schedule: { frequency: 'monthly', start },
    essential: true,
    variable: false,
    active: true,
    createdAt: STAMP,
    updatedAt: STAMP,
    ...extra,
  };
}

let n = 0;
export function txn(extra: Partial<Transaction> & Pick<Transaction, 'type' | 'amount' | 'date' | 'accountId'>): Transaction {
  const stamp = `${extra.date}T12:00:00.000Z`;
  return { id: `t${++n}`, description: extra.type, tags: [], status: 'completed', createdAt: stamp, updatedAt: stamp, ...extra };
}

export function debt(id: string, extra: Partial<Debt>): Debt {
  return {
    id,
    name: id,
    type: 'personal_loan',
    principal: 0,
    balanceAsOf: TODAY,
    interestModel: 'amortizing',
    apr: null,
    paymentAmount: 0,
    schedule: { frequency: 'monthly', start: '2027-04-01' },
    paymentAccountId: 'chk',
    createdAt: STAMP,
    updatedAt: STAMP,
    ...extra,
  };
}

export function goal(id: string, extra: Partial<SavingsGoal>): SavingsGoal {
  return {
    id,
    name: id,
    kind: 'custom',
    target: 100000,
    allocated: 0,
    allocatedAsOf: TODAY,
    priority: 'medium',
    accountId: 'sav',
    isEmergencyFund: false,
    createdAt: STAMP,
    updatedAt: STAMP,
    ...extra,
  };
}
