import { accountDefaults } from '../domain/defaults';
import { ISODate } from '../domain/dates';
import { newId, nowStamp } from '../domain/ids';
import type { Account, AccountType, Asset, Debt, IncomeSource, RecurringObligation, SavingsGoal, Transaction, BudgetPlan, Scenario, FinanceData } from '../domain/types';
import type { Option } from '../ui/fields';
import { ACCOUNT_TYPE_LABELS } from '../domain/defaults';
import { accountBalances, isLiquidAccount } from '../domain/balances';
import { formatMoney } from '../domain/money';

/** Blank records for the forms. Nothing here is persisted until the user saves. */

export function blankAccount(today: ISODate, type: AccountType = 'checking', currency = 'USD'): Account {
  const t = nowStamp();
  return { id: newId('acc_'), name: '', type, currency, openingBalance: 0, openingDate: today, openingSetAt: t, creditLimit: null, ...accountDefaults(type), earmarked: false, createdAt: t, updatedAt: t };
}

export function blankIncome(today: ISODate, accountId: string): IncomeSource {
  const t = nowStamp();
  return { id: newId('inc_'), name: '', type: 'salary', amount: 0, accountId, schedule: { frequency: 'monthly', start: today }, certainty: 'confirmed', active: true, changes: [], createdAt: t, updatedAt: t };
}

export function blankObligation(today: ISODate, accountId: string, kind: RecurringObligation['kind'] = 'bill'): RecurringObligation {
  const t = nowStamp();
  return { id: newId('obl_'), name: '', kind, amount: 0, categoryId: kind === 'subscription' ? 'subscriptions' : 'utilities', accountId, schedule: { frequency: 'monthly', start: today }, essential: kind !== 'subscription', variable: false, active: true, createdAt: t, updatedAt: t };
}

export function blankDebt(today: ISODate, accountId: string): Debt {
  const t = nowStamp();
  return { id: newId('debt_'), name: '', type: 'personal_loan', originalAmount: null, principal: 0, balanceAsOf: today, apr: null, interestModel: 'unknown', paymentAmount: 0, schedule: { frequency: 'monthly', start: today }, remainingPayments: null, paymentAccountId: accountId, linkedAccountId: null, createdAt: t, updatedAt: t };
}

export function blankGoal(today: ISODate, accountId: string): SavingsGoal {
  const t = nowStamp();
  return { id: newId('goal_'), name: '', kind: 'custom', target: 0, allocated: 0, allocatedAsOf: today, targetDate: null, priority: 'medium', accountId, contribution: null, isEmergencyFund: false, createdAt: t, updatedAt: t };
}

export function blankAsset(today: ISODate, currency: string): Asset {
  const t = nowStamp();
  return { id: newId('ast_'), name: '', type: 'other', value: 0, purchaseValue: null, acquisitionDate: null, currency, liquidity: 'illiquid', valuationDate: today, accountId: null, valuations: [], createdAt: t, updatedAt: t };
}

export function blankTransaction(today: ISODate, accountId: string, type: Transaction['type'] = 'expense'): Transaction {
  const t = nowStamp();
  return { id: newId('txn_'), type, amount: 0, date: today, accountId, toAccountId: null, categoryId: type === 'income' ? 'income' : 'groceries', description: '', tags: [], status: 'completed', link: null, createdAt: t, updatedAt: t };
}

export function blankBudget(period: string): BudgetPlan {
  const t = nowStamp();
  return { id: newId('bud_'), period, overall: null, essential: null, discretionary: null, categories: {}, createdAt: t, updatedAt: t };
}

export function blankScenario(name = 'New scenario'): Scenario {
  const t = nowStamp();
  return { id: newId('scn_'), name, caseType: 'base', changes: [], horizonMonths: 12, createdAt: t, updatedAt: t };
}

// ─── Option lists for pickers ───────────────────────────────────────────────

export function accountOptions(data: FinanceData, filter: (a: Account) => boolean = () => true, withBalance = true): Option<string>[] {
  const balances = accountBalances(data);
  return data.accounts
    .filter((a) => !a.archived && filter(a))
    .map((a) => ({ key: a.id, label: a.name || 'Unnamed account', description: `${ACCOUNT_TYPE_LABELS[a.type]}${withBalance ? ` · ${formatMoney(balances[a.id] ?? 0, { currency: a.currency, style: data.prefs.numberFormat })}` : ''}`, icon: (a.type === 'credit_card' ? 'credit-card' : a.type === 'savings' ? 'archive' : a.type === 'investment' ? 'trending-up' : 'briefcase') as any }));
}

export function liquidAccountOptions(data: FinanceData) {
  return accountOptions(data, isLiquidAccount);
}

export function paymentAccountOptions(data: FinanceData) {
  return accountOptions(data, (a) => isLiquidAccount(a) || a.type === 'credit_card');
}

export function categoryOptions(data: FinanceData, opts: { includeIncome?: boolean } = {}): Option<string>[] {
  return data.categories.filter((c) => opts.includeIncome || c.id !== 'income').map((c) => ({ key: c.id, label: c.name, icon: c.icon as any, description: c.essential ? 'Essential' : 'Discretionary' }));
}

export function categoryName(data: FinanceData, id?: string | null): string {
  if (id === 'everyday_essential') return 'Other everyday essentials';
  if (id === 'everyday_discretionary') return 'Other everyday extras';
  return data.categories.find((c) => c.id === id)?.name ?? 'Uncategorized';
}

export function categoryIcon(data: FinanceData, id?: string | null): any {
  return data.categories.find((c) => c.id === id)?.icon ?? 'tag';
}

export function accountName(data: FinanceData, id?: string | null): string {
  return data.accounts.find((a) => a.id === id)?.name ?? 'Unknown account';
}

export function defaultAccountId(data: FinanceData): string {
  return (data.accounts.find((a) => a.type === 'checking' && !a.archived) ?? data.accounts.find((a) => isLiquidAccount(a)) ?? data.accounts[0])?.id ?? '';
}
