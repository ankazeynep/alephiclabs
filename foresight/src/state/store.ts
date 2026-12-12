import { create } from 'zustand';
import { buildDemoData, demoIsStale } from '../domain/demo';
import { emptyData } from '../domain/defaults';
import { localToday, ISODate, addDays } from '../domain/dates';
import { newId, nowStamp } from '../domain/ids';
import { accountBalances } from '../domain/balances';
import { projectDebtFromToday } from '../domain/debts';
import { needsAutoSnapshot, needsNetWorthSnapshot, netWorthSnapshot, takeSnapshot } from '../domain/reports';
import { buildPurchasePlan } from '../domain/purchase';
import type { CollectionItem, CollectionName, FinanceData, Preferences, Transaction, Workspace, PurchaseSimulation } from '../domain/types';
import type { UpcomingItem } from '../domain/planning';
import type { FinanceStore } from '../storage/repository';
import { openStore } from '../storage/openStore';

export type Status = 'loading' | 'ready' | 'error';

interface AppState {
  status: Status;
  error: string | null;
  today: ISODate;
  workspace: Workspace | null;
  data: FinanceData | null;
  hasPersonal: boolean;
  hasDemo: boolean;
  saving: boolean;
  lastSaveError: string | null;

  hydrate(): Promise<void>;
  refreshToday(): void;
  startDemo(): Promise<void>;
  startPersonal(): Promise<void>;
  switchWorkspace(ws: Workspace): Promise<void>;
  leaveToOnboarding(): Promise<void>;

  mutate(fn: (d: FinanceData) => FinanceData): void;
  upsert<C extends CollectionName>(c: C, item: CollectionItem<C>): void;
  upsertMany<C extends CollectionName>(c: C, items: CollectionItem<C>[]): void;
  remove(c: CollectionName, id: string): void;
  setPrefs(p: Partial<Preferences>): void;

  markPaid(item: UpcomingItem, opts?: { amount?: number; date?: ISODate; accountId?: string; transactionId?: string | null }): void;
  skipOccurrence(item: UpcomingItem): void;
  updateBalance(accountId: string, newBalance: number, note?: string): void;
  commitSimulation(sim: PurchaseSimulation): void;
  dismissAlert(key: string): void;
  restoreDemo(): Promise<void>;
  clearPersonal(): Promise<void>;
  importPersonal(data: FinanceData): Promise<void>;
  takeForecastSnapshot(): void;
}

let store: FinanceStore | null = null;
let queue: Promise<void> = Promise.resolve();

function persist(prev: FinanceData | null, next: FinanceData, set: (p: Partial<AppState>) => void) {
  if (!store) return;
  const s = store;
  set({ saving: true });
  queue = queue
    .then(() => s.saveDiff(prev, next))
    .then(() => set({ saving: false, lastSaveError: null }))
    .catch((e) => set({ saving: false, lastSaveError: String(e?.message ?? e) }));
}

function replaceById<T extends { id: string }>(list: T[], item: T): T[] {
  const i = list.findIndex((x) => x.id === item.id);
  if (i < 0) return [...list, item];
  const copy = list.slice();
  copy[i] = item;
  return copy;
}

/** Automatic monthly forecast and net-worth snapshots (never rewritten afterwards). */
function withAutoSnapshots(d: FinanceData, today: ISODate): FinanceData {
  let next = d;
  if (d.accounts.length && needsAutoSnapshot(d, today)) next = { ...next, forecastSnapshots: [...next.forecastSnapshots, takeSnapshot(next, today, true)] };
  if (d.accounts.length && needsNetWorthSnapshot(next, today)) next = { ...next, netWorthSnapshots: [...next.netWorthSnapshots, netWorthSnapshot(next, today)] };
  return next;
}

export const useApp = create<AppState>((set, get) => ({
  status: 'loading',
  error: null,
  today: localToday(),
  workspace: null,
  data: null,
  hasPersonal: false,
  hasDemo: false,
  saving: false,
  lastSaveError: null,

  async hydrate() {
    try {
      store = await openStore();
      const today = localToday();
      const ws = await store.getActiveWorkspace();
      const hasPersonal = await store.hasWorkspace('personal');
      const hasDemo = await store.hasWorkspace('demo');
      let data = ws ? await store.load(ws) : null;
      if (data && ws === 'demo' && demoIsStale(data, today) && !data.meta.modified) {
        data = buildDemoData(today);
        await store.replace(data);
      }
      if (data) {
        const withSnaps = withAutoSnapshots(data, today);
        if (withSnaps !== data) {
          await store.saveDiff(data, withSnaps);
          data = withSnaps;
        }
      }
      set({ status: 'ready', today, workspace: data ? ws : null, data, hasPersonal, hasDemo });
    } catch (e: any) {
      set({ status: 'error', error: String(e?.message ?? e) });
    }
  },

  refreshToday() {
    const today = localToday();
    if (today !== get().today) set({ today });
  },

  async startDemo() {
    const today = localToday();
    let data = store ? await store.load('demo') : null;
    if (!data || (demoIsStale(data, today) && !data.meta.modified)) {
      data = buildDemoData(today);
      await store?.replace(data);
    }
    await store?.setActiveWorkspace('demo');
    set({ data, workspace: 'demo', today, hasDemo: true });
  },

  async startPersonal() {
    const today = localToday();
    let data = store ? await store.load('personal') : null;
    if (!data) {
      data = emptyData('personal', today);
      data.prefs.onboarded = true;
      await store?.replace(data);
    }
    await store?.setActiveWorkspace('personal');
    set({ data, workspace: 'personal', today, hasPersonal: true });
  },

  async switchWorkspace(ws) {
    if (ws === 'demo') return get().startDemo();
    return get().startPersonal();
  },

  async leaveToOnboarding() {
    await store?.setActiveWorkspace(null);
    set({ workspace: null, data: null });
  },

  mutate(fn) {
    const prev = get().data;
    if (!prev) return;
    let next = fn(prev);
    if (next === prev) return;
    if (next.workspace === 'demo' && !next.meta.modified) next = { ...next, meta: { ...next.meta, modified: true } };
    set({ data: next });
    persist(prev, next, set);
  },

  upsert(c, item) {
    const stamped = 'updatedAt' in (item as any) ? { ...(item as any), updatedAt: nowStamp() } : item;
    get().mutate((d) => ({ ...d, [c]: replaceById(d[c] as any[], stamped as any) }));
  },

  upsertMany(c, items) {
    get().mutate((d) => {
      let list = d[c] as any[];
      for (const it of items) list = replaceById(list, it as any);
      return { ...d, [c]: list };
    });
  },

  remove(c, id) {
    get().mutate((d) => {
      const next: FinanceData = { ...d, [c]: (d[c] as { id: string }[]).filter((x) => x.id !== id) } as FinanceData;
      // Clean up references so nothing dangles
      if (c === 'accounts') {
        next.transactions = next.transactions.filter((t) => t.accountId !== id && t.toAccountId !== id);
      }
      if (c === 'debts') next.transactions = next.transactions.map((t) => (t.debtId === id ? { ...t, debtId: null } : t));
      return next;
    });
  },

  setPrefs(p) {
    get().mutate((d) => ({ ...d, prefs: { ...d.prefs, ...p } }));
  },

  markPaid(item, opts = {}) {
    const d = get().data;
    if (!d) return;
    const today = get().today;
    const date = opts.date ?? (item.occurrence < today ? item.occurrence : today);
    const amount = opts.amount ?? item.amount;
    const link = { kind: item.sourceType === 'obligation' ? 'obligation' : item.sourceType, sourceId: item.sourceId, occurrenceDate: item.occurrence } as Transaction['link'];
    const stamp = nowStamp();
    const base = { id: newId('tx_'), date, amount, tags: [] as string[], status: 'completed' as const, createdAt: stamp, updatedAt: stamp, link };
    // Reconcile an existing transaction instead of creating a new one
    if (opts.transactionId) {
      const t = d.transactions.find((x) => x.id === opts.transactionId);
      if (t) {
        get().upsert('transactions', { ...t, link });
        return;
      }
    }
    if (item.sourceType === 'obligation') {
      const ob = d.obligations.find((o) => o.id === item.sourceId);
      get().upsert('transactions', { ...base, type: 'expense', accountId: opts.accountId ?? ob?.accountId ?? item.accountId!, categoryId: ob?.categoryId ?? 'other', description: ob?.name ?? item.label });
    } else if (item.sourceType === 'income') {
      const inc = d.incomes.find((i) => i.id === item.sourceId);
      get().upsert('transactions', { ...base, type: 'income', accountId: opts.accountId ?? inc?.accountId ?? item.accountId!, categoryId: 'income', description: inc?.name ?? item.label });
    } else if (item.sourceType === 'debt') {
      const debt = d.debts.find((x) => x.id === item.sourceId);
      if (!debt) return;
      const tx: Transaction = { ...base, type: 'debt_payment', accountId: opts.accountId ?? debt.paymentAccountId, toAccountId: debt.linkedAccountId ?? null, categoryId: 'debt', description: `${debt.name} payment`, debtId: debt.id };
      get().mutate((cur) => {
        let debts = cur.debts;
        if (!debt.linkedAccountId) {
          // Reduce the outstanding principal by the principal portion when it is known
          const proj = projectDebtFromToday(debt, { accounts: cur.accounts, balances: accountBalances(cur), transactions: cur.transactions, today: get().today, overdueSince: addDays(get().today, -30) });
          const p = proj.payments.find((x) => x.date === item.occurrence);
          const principalPart = p?.principal ?? amount;
          debts = cur.debts.map((x) => (x.id === debt.id ? { ...x, principal: Math.max(0, x.principal - Math.min(principalPart, amount)), balanceAsOf: item.occurrence > x.balanceAsOf ? item.occurrence : x.balanceAsOf, remainingPayments: x.remainingPayments ? x.remainingPayments - 1 : x.remainingPayments, updatedAt: stamp } : x));
        }
        return { ...cur, debts, transactions: [...cur.transactions, tx] };
      });
    } else if (item.sourceType === 'goal') {
      const g = d.goals.find((x) => x.id === item.sourceId);
      if (!g) return;
      const from = g.contribution?.sourceAccountId ?? g.accountId;
      get().mutate((cur) => {
        const goals = cur.goals.map((x) => (x.id === g.id ? { ...x, allocated: x.allocated + amount, allocatedAsOf: item.occurrence, updatedAt: stamp } : x));
        const txs = from !== g.accountId ? [...cur.transactions, { ...base, type: 'savings_transfer' as const, accountId: from, toAccountId: g.accountId, description: `${g.name} contribution`, goalId: g.id }] : cur.transactions;
        return { ...cur, goals, transactions: txs };
      });
    } else if (item.sourceType === 'transaction') {
      const t = d.transactions.find((x) => x.id === item.sourceId);
      if (t) get().upsert('transactions', { ...t, status: 'completed', date, amount, createdAt: stamp });
    }
  },

  skipOccurrence(item) {
    const add = (list?: string[]) => Array.from(new Set([...(list ?? []), item.occurrence]));
    if (item.sourceType === 'obligation') get().mutate((d) => ({ ...d, obligations: d.obligations.map((o) => (o.id === item.sourceId ? { ...o, skipped: add(o.skipped) } : o)) }));
    if (item.sourceType === 'income') get().mutate((d) => ({ ...d, incomes: d.incomes.map((o) => (o.id === item.sourceId ? { ...o, skipped: add(o.skipped) } : o)) }));
    if (item.sourceType === 'debt') get().mutate((d) => ({ ...d, debts: d.debts.map((o) => (o.id === item.sourceId ? { ...o, skipped: add(o.skipped) } : o)) }));
    if (item.sourceType === 'goal') get().mutate((d) => ({ ...d, goals: d.goals.map((g) => (g.id === item.sourceId ? { ...g, allocatedAsOf: item.occurrence > g.allocatedAsOf ? item.occurrence : g.allocatedAsOf } : g)) }));
    if (item.sourceType === 'transaction') get().remove('transactions', item.sourceId);
  },

  updateBalance(accountId, newBalance, note) {
    const d = get().data;
    if (!d) return;
    const current = accountBalances(d)[accountId] ?? 0;
    const diff = newBalance - current;
    if (diff === 0) return;
    const stamp = nowStamp();
    get().upsert('transactions', {
      id: newId('tx_'),
      type: 'adjustment',
      amount: diff,
      date: get().today,
      accountId,
      description: note || 'Balance update',
      tags: [],
      status: 'completed',
      createdAt: stamp,
      updatedAt: stamp,
    });
  },

  commitSimulation(sim) {
    const d = get().data;
    if (!d) return;
    const plan = buildPurchasePlan(sim.input);
    const stamp = nowStamp();
    const accountId = sim.input.accountId ?? d.accounts.find((a) => a.includeInLiquid)?.id ?? d.accounts[0]?.id;
    if (!accountId || !plan.valid) return;
    const txs: Transaction[] = plan.payments.map((p, i) => ({
      id: newId('tx_'),
      type: 'expense',
      amount: p.amount,
      date: p.date,
      accountId,
      categoryId: sim.input.categoryId ?? 'shopping',
      description: plan.payments.length > 1 ? `${sim.name} · ${p.label}` : sim.name,
      notes: `Planned from simulation "${sim.name}".`,
      tags: ['planned'],
      status: 'scheduled',
      link: { kind: 'simulation', sourceId: sim.id, occurrenceDate: p.date },
      createdAt: stamp,
      updatedAt: stamp,
    }));
    get().mutate((cur) => ({
      ...cur,
      transactions: [...cur.transactions, ...txs],
      simulations: cur.simulations.map((s) => (s.id === sim.id ? { ...s, committedAt: stamp, committedRefs: txs.map((t) => ({ collection: 'transactions' as const, id: t.id })), updatedAt: stamp } : s)),
    }));
  },

  dismissAlert(key) {
    get().mutate((d) => ({ ...d, dismissedAlerts: [...d.dismissedAlerts.filter((x) => x.id !== key), { id: key, dismissedAt: nowStamp() }] }));
  },

  async restoreDemo() {
    const today = localToday();
    const data = buildDemoData(today);
    await store?.replace(data);
    if (get().workspace === 'demo') set({ data, today });
    set({ hasDemo: true });
  },

  async clearPersonal() {
    await store?.clear('personal');
    if (get().workspace === 'personal') {
      await store?.setActiveWorkspace(null);
      set({ data: null, workspace: null });
    }
    set({ hasPersonal: false });
  },

  async importPersonal(data) {
    const next = { ...data, workspace: 'personal' as const, prefs: { ...data.prefs, onboarded: true } };
    await store?.replace(next);
    await store?.setActiveWorkspace('personal');
    set({ data: next, workspace: 'personal', hasPersonal: true });
  },

  takeForecastSnapshot() {
    const d = get().data;
    if (!d) return;
    const snap = takeSnapshot(d, get().today, false);
    get().mutate((cur) => ({ ...cur, forecastSnapshots: [...cur.forecastSnapshots, snap] }));
  },
}));

/** The active dataset. Only call inside screens rendered after onboarding. */
export function useData(): FinanceData {
  const d = useApp((s) => s.data);
  if (!d) throw new Error('No active workspace');
  return d;
}
