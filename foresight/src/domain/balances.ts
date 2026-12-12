import type { ISODate } from './dates';
import type { Minor } from './money';
import type { Account, Asset, Debt, FinanceData, SavingsGoal, Transaction } from './types';

/**
 * A completed transaction changes an account balance only if it happened after the balance
 * snapshot was taken: dated after the snapshot date, or on that date but recorded after the
 * snapshot was set. History entered for earlier dates is kept for reports but never applied
 * to a balance that already includes it.
 */
export function transactionAppliesToBalance(t: Transaction, account: Account): boolean {
  if (t.status !== 'completed') return false;
  if (t.date > account.openingDate) return true;
  if (t.date < account.openingDate) return false;
  return t.createdAt >= account.openingSetAt;
}

/** Signed effect of a transaction on one account. */
export function transactionEffect(t: Transaction, accountId: string): Minor {
  let effect = 0;
  if (t.accountId === accountId) {
    switch (t.type) {
      case 'income':
      case 'refund':
        effect += t.amount;
        break;
      case 'adjustment':
        effect += t.amount;
        break;
      default:
        effect -= t.amount;
    }
  }
  if (t.toAccountId && t.toAccountId === accountId && t.type !== 'income' && t.type !== 'expense' && t.type !== 'refund' && t.type !== 'adjustment') {
    effect += t.amount;
  }
  return effect;
}

export function accountBalance(account: Account, transactions: Transaction[]): Minor {
  let bal = account.openingBalance;
  for (const t of transactions) {
    if ((t.accountId === account.id || t.toAccountId === account.id) && transactionAppliesToBalance(t, account)) {
      bal += transactionEffect(t, account.id);
    }
  }
  return bal;
}

export function accountBalances(data: Pick<FinanceData, 'accounts' | 'transactions'>): Record<string, Minor> {
  const out: Record<string, Minor> = {};
  const byId = new Map(data.accounts.map((a) => [a.id, a]));
  for (const a of data.accounts) out[a.id] = a.openingBalance;
  for (const t of data.transactions) {
    if (t.status !== 'completed') continue;
    for (const id of [t.accountId, t.toAccountId]) {
      if (!id) continue;
      const acc = byId.get(id);
      if (acc && transactionAppliesToBalance(t, acc)) out[id] += transactionEffect(t, id);
      if (t.accountId === t.toAccountId) break;
    }
  }
  return out;
}

export function isLiability(account: Account): boolean {
  return account.type === 'credit_card';
}

/** Accounts whose balance counts as spendable liquid cash. Credit cards never do. */
export function isLiquidAccount(account: Account): boolean {
  return account.includeInLiquid && !isLiability(account) && !account.archived;
}

export interface GoalAllocationCheck {
  accountId: string;
  allocated: Minor;
  balance: Minor;
  overAllocatedBy: Minor;
}

/** Goal allocations whose total exceeds the balance of the account holding them. */
export function overAllocations(goals: SavingsGoal[], accounts: Account[], balances: Record<string, Minor>): GoalAllocationCheck[] {
  const byAccount = new Map<string, Minor>();
  for (const g of goals) {
    if (g.archived) continue;
    byAccount.set(g.accountId, (byAccount.get(g.accountId) ?? 0) + g.allocated);
  }
  const out: GoalAllocationCheck[] = [];
  for (const [accountId, allocated] of byAccount) {
    const balance = Math.max(0, balances[accountId] ?? 0);
    if (allocated > balance && accounts.some((a) => a.id === accountId)) {
      out.push({ accountId, allocated, balance, overAllocatedBy: allocated - balance });
    }
  }
  return out;
}

export interface CashPosition {
  /** Sum of liquid asset accounts (checking, savings, cash, wallets). */
  liquid: Minor;
  /** Liquid money set aside: goal allocations and earmarked accounts (never double counted). */
  protected: Minor;
  emergency: Minor;
  /** liquid − protected. */
  unallocated: Minor;
  /** Minimum operating cash the user wants to keep, on top of protected funds. */
  reserve: Minor;
  /** unallocated − reserve: what can reasonably be spent today. */
  available: Minor;
  /** Total of all asset accounts, liquid or not. */
  owned: Minor;
}

/**
 * Protected funds per liquid account: the whole balance for earmarked accounts, otherwise
 * the goal allocations held there, capped at the balance so nothing is counted twice.
 */
export function protectedByAccount(data: Pick<FinanceData, 'accounts' | 'goals'>, balances: Record<string, Minor>): Record<string, { total: Minor; emergency: Minor }> {
  const out: Record<string, { total: Minor; emergency: Minor }> = {};
  for (const a of data.accounts) {
    if (!isLiquidAccount(a)) continue;
    const bal = Math.max(0, balances[a.id] ?? 0);
    const goals = data.goals.filter((g) => g.accountId === a.id && !g.archived);
    const allocated = goals.reduce((s, g) => s + g.allocated, 0);
    const emergencyAlloc = goals.filter((g) => g.isEmergencyFund).reduce((s, g) => s + g.allocated, 0);
    const total = a.earmarked ? bal : Math.min(bal, allocated);
    out[a.id] = { total, emergency: Math.min(emergencyAlloc, total) };
  }
  return out;
}

export function cashPosition(data: FinanceData, balances = accountBalances(data)): CashPosition {
  let liquid = 0;
  let owned = 0;
  for (const a of data.accounts) {
    if (a.archived) continue;
    if (isLiquidAccount(a)) liquid += balances[a.id] ?? 0;
    if (!isLiability(a)) owned += Math.max(0, balances[a.id] ?? 0);
  }
  const prot = protectedByAccount(data, balances);
  const protectedTotal = Object.values(prot).reduce((s, p) => s + p.total, 0);
  const emergency = Object.values(prot).reduce((s, p) => s + p.emergency, 0);
  const unallocated = liquid - protectedTotal;
  const reserve = data.prefs.minReserve;
  return { liquid, protected: protectedTotal, emergency, unallocated, reserve, available: unallocated - reserve, owned };
}

/** Outstanding balance of a debt today. Credit-card debts read their linked account. */
export function debtBalance(debt: Debt, accounts: Account[], balances: Record<string, Minor>): Minor {
  if (debt.linkedAccountId) {
    const acc = accounts.find((a) => a.id === debt.linkedAccountId);
    if (acc) return Math.max(0, -(balances[acc.id] ?? 0));
  }
  return Math.max(0, debt.principal);
}

export interface NetWorth {
  assets: Minor;
  liabilities: Minor;
  netWorth: Minor;
  liquidAssets: Minor;
  illiquidAssets: Minor;
  byAssetType: Record<string, Minor>;
  byLiability: { id: string; name: string; amount: Minor }[];
  accountAssets: Minor;
  trackedAssets: Minor;
}

/**
 * Net worth = total assets − total liabilities.
 * - Asset accounts count at their balance; holdings recorded inside an account are not added again.
 * - Credit-card balances count once, through the card account (the linked debt is skipped).
 * - Credit limits are never counted.
 */
export function netWorth(data: FinanceData, balances = accountBalances(data)): NetWorth {
  let assets = 0;
  let liabilities = 0;
  let liquidAssets = 0;
  let illiquidAssets = 0;
  let accountAssets = 0;
  let trackedAssets = 0;
  const byAssetType: Record<string, Minor> = {};
  const byLiability: { id: string; name: string; amount: Minor }[] = [];
  const add = (type: string, v: Minor) => (byAssetType[type] = (byAssetType[type] ?? 0) + v);

  for (const a of data.accounts) {
    if (a.archived || !a.includeInNetWorth) continue;
    const bal = balances[a.id] ?? 0;
    if (isLiability(a)) {
      const owed = Math.max(0, -bal);
      liabilities += owed;
      if (owed > 0) byLiability.push({ id: a.id, name: a.name, amount: owed });
      if (bal > 0) {
        assets += bal; // a credit balance on a card is money owed to you
        accountAssets += bal;
      }
      continue;
    }
    if (bal >= 0) {
      assets += bal;
      accountAssets += bal;
      if (isLiquidAccount(a)) liquidAssets += bal;
      else illiquidAssets += bal;
      add(a.type === 'investment' ? 'investments' : a.type === 'savings' ? 'savings' : 'cash', bal);
    } else {
      liabilities += -bal; // overdrawn account
      byLiability.push({ id: a.id, name: `${a.name} (overdrawn)`, amount: -bal });
    }
  }
  const countedAccounts = new Set(data.accounts.filter((a) => !a.archived && a.includeInNetWorth).map((a) => a.id));
  for (const asset of data.assets) {
    if (asset.accountId && countedAccounts.has(asset.accountId)) continue; // already in the account balance
    assets += asset.value;
    trackedAssets += asset.value;
    if (asset.liquidity === 'liquid') liquidAssets += asset.value;
    else illiquidAssets += asset.value;
    add(asset.type, asset.value);
  }
  for (const d of data.debts) {
    if (d.linkedAccountId && data.accounts.some((a) => a.id === d.linkedAccountId)) continue; // counted via the card
    const bal = Math.max(0, d.principal);
    liabilities += bal;
    if (bal > 0) byLiability.push({ id: d.id, name: d.name, amount: bal });
  }
  return { assets, liabilities, netWorth: assets - liabilities, liquidAssets, illiquidAssets, byAssetType, byLiability, accountAssets, trackedAssets };
}

/** Sum of holdings recorded inside an account, for reconciling with the account balance. */
export function holdingsForAccount(assets: Asset[], accountId: string): Minor {
  return assets.filter((a) => a.accountId === accountId).reduce((s, a) => s + a.value, 0);
}

export function availableCredit(account: Account, balance: Minor): Minor | null {
  if (account.type !== 'credit_card' || account.creditLimit == null) return null;
  return Math.max(0, account.creditLimit + Math.min(0, balance));
}

export function liquidBalanceOn(date: ISODate, data: FinanceData): Minor {
  // Walk back from today's balances by reversing completed transactions after `date`.
  const balances = accountBalances(data);
  let liquid = 0;
  const liquidIds = new Set(data.accounts.filter(isLiquidAccount).map((a) => a.id));
  for (const id of liquidIds) liquid += balances[id] ?? 0;
  const byId = new Map(data.accounts.map((a) => [a.id, a]));
  for (const t of data.transactions) {
    if (t.status !== 'completed' || t.date <= date) continue;
    for (const id of [t.accountId, t.toAccountId]) {
      if (!id || !liquidIds.has(id)) continue;
      const acc = byId.get(id)!;
      if (transactionAppliesToBalance(t, acc)) liquid -= transactionEffect(t, id);
    }
  }
  return liquid;
}
