import { isValidDate } from './dates';
import { SCHEMA_VERSION, DEFAULT_CATEGORIES, defaultPreferences } from './defaults';
import type { ForecastResult } from './forecast';
import { formatDate } from './dates';
import { COLLECTIONS, FinanceData, Workspace } from './types';

export const BACKUP_FORMAT = 'foresight-backup';

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  schemaVersion: number;
  exportedAt: string;
  app: string;
  data: Omit<FinanceData, 'workspace'> & { workspace?: Workspace };
}

export function makeBackup(data: FinanceData, appName: string): BackupFile {
  return { format: BACKUP_FORMAT, schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), app: appName, data };
}

export interface ValidationResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
  data?: FinanceData;
  summary?: Record<string, number>;
}

type Check = (v: unknown) => boolean;
const isStr: Check = (v) => typeof v === 'string';
const isOptStr: Check = (v) => v == null || typeof v === 'string';
const isInt: Check = (v) => typeof v === 'number' && Number.isInteger(v);
const isOptInt: Check = (v) => v == null || isInt(v);
const isBool: Check = (v) => typeof v === 'boolean';
const isDate: Check = (v) => isValidDate(v);
const isOptDate: Check = (v) => v == null || isValidDate(v);
const isSchedule: Check = (v) => !!v && typeof v === 'object' && isStr((v as any).frequency) && isDate((v as any).start) && isOptDate((v as any).end);
const isArr: Check = (v) => Array.isArray(v);

const RULES: Partial<Record<(typeof COLLECTIONS)[number], Record<string, Check>>> = {
  accounts: { id: isStr, name: isStr, type: isStr, currency: isStr, openingBalance: isInt, openingDate: isDate, openingSetAt: isStr, includeInLiquid: isBool, includeInNetWorth: isBool, earmarked: isBool, creditLimit: isOptInt },
  categories: { id: isStr, name: isStr, essential: isBool },
  transactions: { id: isStr, type: isStr, amount: isInt, date: isDate, accountId: isStr, toAccountId: isOptStr, status: isStr, tags: isArr, createdAt: isStr },
  incomes: { id: isStr, name: isStr, amount: isInt, accountId: isStr, schedule: isSchedule, certainty: isStr, active: isBool, changes: isArr },
  obligations: { id: isStr, name: isStr, amount: isInt, accountId: isStr, categoryId: isStr, schedule: isSchedule, essential: isBool, variable: isBool, active: isBool },
  debts: { id: isStr, name: isStr, type: isStr, principal: isInt, balanceAsOf: isDate, interestModel: isStr, paymentAmount: isInt, schedule: isSchedule, paymentAccountId: isStr },
  goals: { id: isStr, name: isStr, target: isInt, allocated: isInt, allocatedAsOf: isDate, accountId: isStr, priority: isStr, isEmergencyFund: isBool, targetDate: isOptDate },
  assets: { id: isStr, name: isStr, type: isStr, value: isInt, liquidity: isStr, valuationDate: isDate, valuations: isArr },
  budgets: { id: isStr, period: isStr, categories: (v) => !!v && typeof v === 'object' },
  simulations: { id: isStr, name: isStr, input: (v) => !!v && typeof v === 'object' },
  scenarios: { id: isStr, name: isStr, changes: isArr, caseType: isStr },
  forecastSnapshots: { id: isStr, startDate: isDate, months: isArr },
  netWorthSnapshots: { id: isStr, date: isDate, assets: isInt, liabilities: isInt },
  dismissedAlerts: { id: isStr },
};

const ENUMS: Record<string, Record<string, string[]>> = {
  accounts: { type: ['checking', 'savings', 'cash', 'wallet', 'credit_card', 'investment', 'other'] },
  transactions: { type: ['income', 'expense', 'transfer', 'refund', 'debt_payment', 'savings_transfer', 'investment_contribution', 'adjustment'], status: ['completed', 'scheduled'] },
  incomes: { certainty: ['confirmed', 'expected', 'uncertain'] },
  debts: { interestModel: ['amortizing', 'interest_free', 'unknown'] },
};

/** Validate a parsed backup before anything is written. Never partially applies. */
export function validateBackup(raw: unknown, today: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!raw || typeof raw !== 'object') return { ok: false, errors: ['The file is not a JSON object.'], warnings };
  const file = raw as Partial<BackupFile>;
  if (file.format !== BACKUP_FORMAT) return { ok: false, errors: ['This is not a Foresight backup file.'], warnings };
  if (!isInt(file.schemaVersion)) return { ok: false, errors: ['The backup has no schema version.'], warnings };
  if ((file.schemaVersion as number) > SCHEMA_VERSION) return { ok: false, errors: [`The backup was made by a newer version (schema ${file.schemaVersion}). Update the app to import it.`], warnings };
  const d = file.data as any;
  if (!d || typeof d !== 'object') return { ok: false, errors: ['The backup contains no data.'], warnings };
  const summary: Record<string, number> = {};
  for (const c of COLLECTIONS) {
    const list = d[c];
    if (list == null) {
      warnings.push(`No ${c} in the backup; it will be empty.`);
      continue;
    }
    if (!Array.isArray(list)) {
      errors.push(`"${c}" must be a list.`);
      continue;
    }
    summary[c] = list.length;
    const rules = RULES[c] ?? {};
    const ids = new Set<string>();
    list.forEach((item: any, i: number) => {
      if (!item || typeof item !== 'object') {
        errors.push(`${c} #${i + 1} is not an object.`);
        return;
      }
      for (const [field, check] of Object.entries(rules)) {
        if (!check(item[field])) errors.push(`${c} #${i + 1}: field "${field}" is missing or invalid.`);
      }
      for (const [field, allowed] of Object.entries(ENUMS[c] ?? {})) {
        if (item[field] != null && !allowed.includes(item[field])) errors.push(`${c} #${i + 1}: "${field}" has unknown value "${item[field]}".`);
      }
      if (ids.has(item.id)) errors.push(`${c}: duplicate id "${item.id}".`);
      ids.add(item.id);
    });
  }
  // Referential integrity
  if (!errors.length) {
    const accountIds = new Set((d.accounts ?? []).map((a: any) => a.id));
    for (const t of d.transactions ?? []) {
      if (!accountIds.has(t.accountId)) errors.push(`Transaction "${t.description ?? t.id}" refers to a missing account.`);
      if (t.toAccountId && !accountIds.has(t.toAccountId)) errors.push(`Transaction "${t.description ?? t.id}" refers to a missing destination account.`);
    }
    for (const i of d.incomes ?? []) if (!accountIds.has(i.accountId)) errors.push(`Income "${i.name}" refers to a missing account.`);
    for (const o of d.obligations ?? []) if (!accountIds.has(o.accountId)) errors.push(`Bill "${o.name}" refers to a missing account.`);
    for (const g of d.goals ?? []) if (!accountIds.has(g.accountId)) errors.push(`Goal "${g.name}" refers to a missing account.`);
  }
  if (errors.length) return { ok: false, errors: errors.slice(0, 20).concat(errors.length > 20 ? [`…and ${errors.length - 20} more problems.`] : []), warnings };

  const prefs = { ...defaultPreferences(today), ...(d.prefs ?? {}) };
  const data: FinanceData = {
    schemaVersion: SCHEMA_VERSION,
    workspace: 'personal',
    meta: { generatedOn: null, modified: true },
    prefs,
    accounts: d.accounts ?? [],
    categories: d.categories?.length ? d.categories : DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    transactions: d.transactions ?? [],
    incomes: d.incomes ?? [],
    obligations: d.obligations ?? [],
    debts: d.debts ?? [],
    goals: d.goals ?? [],
    assets: d.assets ?? [],
    budgets: d.budgets ?? [],
    simulations: d.simulations ?? [],
    scenarios: d.scenarios ?? [],
    forecastSnapshots: d.forecastSnapshots ?? [],
    netWorthSnapshots: d.netWorthSnapshots ?? [],
    dismissedAlerts: d.dismissedAlerts ?? [],
  };
  return { ok: true, errors, warnings, data, summary };
}

// ─── CSV ────────────────────────────────────────────────────────────────────

export function csvEscape(v: unknown): string {
  const s = v == null ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function toCsv(rows: (string | number | null | undefined)[][]): string {
  return rows.map((r) => r.map(csvEscape).join(',')).join('\n') + '\n';
}

const major = (m: number, digits = 2) => (m / 10 ** digits).toFixed(digits);

export function transactionsCsv(data: FinanceData): string {
  const acc = new Map(data.accounts.map((a) => [a.id, a.name]));
  const cat = new Map(data.categories.map((c) => [c.id, c.name]));
  const rows: (string | number | null)[][] = [['date', 'type', 'status', 'description', 'category', 'account', 'to_account', 'amount', 'currency', 'tags', 'notes']];
  for (const t of data.transactions.slice().sort((a, b) => (a.date < b.date ? -1 : 1))) {
    rows.push([t.date, t.type, t.status, t.description, t.categoryId ? cat.get(t.categoryId) ?? t.categoryId : '', acc.get(t.accountId) ?? t.accountId, t.toAccountId ? acc.get(t.toAccountId) ?? t.toAccountId : '', major(t.amount), data.prefs.currency, t.tags.join(' '), t.notes ?? '']);
  }
  return toCsv(rows);
}

export function forecastCsv(f: ForecastResult, data: FinanceData, granularity: 'daily' | 'monthly' = 'monthly'): string {
  if (granularity === 'monthly') {
    const rows: (string | number)[][] = [['period', 'opening', 'income', 'expenses', 'debt_payments', 'savings_moved', 'one_time', 'net', 'closing', 'lowest_balance', 'lowest_date', 'funding_gap', 'status']];
    for (const m of f.months) rows.push([m.period, major(m.opening), major(m.income), major(m.expenses), major(m.debt), major(m.savings), major(m.oneTime), major(m.net), major(m.closing), major(m.low), m.lowDate, major(m.fundingGap), m.status]);
    return toCsv(rows);
  }
  const rows: (string | number)[][] = [['date', 'opening', 'inflow', 'outflow', 'closing', 'lowest_intraday', 'protected', 'available_after_reserve', 'events']];
  for (const d of f.days)
    rows.push([d.date, major(d.opening), major(d.inflow), major(d.outflow), major(d.closing), major(d.low), major(d.protected), major(d.available), d.eventIdx.map((i) => f.events[i].label).join('; ')]);
  void data;
  void formatDate;
  return toCsv(rows);
}
