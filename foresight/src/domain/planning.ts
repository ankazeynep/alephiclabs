import { accountBalances, cashPosition, isLiquidAccount } from './balances';
import { addDays, addMonths, diffDays, ISODate, PeriodKey, periodOf, periodRange } from './dates';
import { settledOccurrences } from './debts';
import { buildEvents, ForecastEvent, incomeAmountOn, overdueSince } from './forecast';
import { formatMoney, Minor, roundMinor } from './money';
import { monthlyEquivalent, nextOccurrence, occurrences } from './schedule';
import type { BudgetPlan, Category, FinanceData, SavingsGoal, Transaction } from './types';
import { monthlyEssentialSpending } from './purchase';

// ─── Goals ──────────────────────────────────────────────────────────────────

export interface GoalProgress {
  goal: SavingsGoal;
  progress: number;
  remaining: Minor;
  monthlyContribution: Minor;
  requiredMonthly: Minor | null;
  projectedCompletion: ISODate | null;
  onTrack: boolean | null;
  status: 'complete' | 'on_track' | 'behind' | 'no_plan' | 'no_deadline';
}

export function goalProgress(goal: SavingsGoal, today: ISODate, contributionFactor = 1): GoalProgress {
  const remaining = Math.max(0, goal.target - goal.allocated);
  const progress = goal.target > 0 ? Math.min(1, goal.allocated / goal.target) : 0;
  const c = goal.contribution;
  const monthlyContribution = c && c.amount > 0 ? roundMinor(monthlyEquivalent(c.amount * contributionFactor, c.schedule)) : 0;
  let projectedCompletion: ISODate | null = null;
  if (remaining === 0) projectedCompletion = today;
  else if (c && c.amount > 0 && contributionFactor > 0) {
    let left = remaining;
    const amt = roundMinor(c.amount * contributionFactor);
    const from = addDays(goal.allocatedAsOf > today ? goal.allocatedAsOf : today, goal.allocatedAsOf >= today ? 1 : 0);
    for (const d of occurrences(c.schedule, from, addMonths(today, 12 * 30))) {
      left -= amt;
      if (left <= 0) {
        projectedCompletion = d;
        break;
      }
    }
  }
  let requiredMonthly: Minor | null = null;
  if (goal.targetDate && remaining > 0) {
    const months = Math.max(1, diffDays(goal.targetDate, today) / 30.4375);
    requiredMonthly = goal.targetDate <= today ? remaining : roundMinor(remaining / months);
  }
  let onTrack: boolean | null = null;
  let status: GoalProgress['status'];
  if (remaining === 0) {
    status = 'complete';
    onTrack = true;
  } else if (!c || c.amount <= 0) status = 'no_plan';
  else if (!goal.targetDate) status = 'no_deadline';
  else {
    onTrack = projectedCompletion != null && projectedCompletion <= goal.targetDate;
    status = onTrack ? 'on_track' : 'behind';
  }
  return { goal, progress, remaining, monthlyContribution, requiredMonthly, projectedCompletion, onTrack, status };
}

// ─── Emergency fund ─────────────────────────────────────────────────────────

export interface EmergencyFundStatus {
  current: Minor;
  essentialMonthly: Minor;
  coverageMonths: number | null;
  target: Minor;
  targetMonths: number | null;
  remaining: Minor;
  goal: SavingsGoal | null;
  basis: string[];
}

export function emergencyFund(data: FinanceData): EmergencyFundStatus {
  const pos = cashPosition(data);
  const goal = data.goals.find((g) => g.isEmergencyFund && !g.archived) ?? null;
  const essentialMonthly = monthlyEssentialSpending(data);
  const current = goal ? goal.allocated : pos.emergency;
  const t = data.prefs.emergencyTarget;
  const target = t.mode === 'amount' ? t.amount : roundMinor(essentialMonthly * t.months);
  const basis: string[] = [];
  basis.push(`Essential spending is about ${formatMoney(essentialMonthly, { currency: data.prefs.currency, style: data.prefs.numberFormat, cents: false })} per month: essential bills, debt payments and your everyday essentials estimate.`);
  basis.push(goal ? `Coverage uses the money allocated to “${goal.name}”.` : 'Coverage uses money set aside as emergency funds.');
  return {
    current,
    essentialMonthly,
    coverageMonths: essentialMonthly > 0 ? Math.round((current / essentialMonthly) * 10) / 10 : null,
    target,
    targetMonths: t.mode === 'months' ? t.months : essentialMonthly > 0 ? Math.round((t.amount / essentialMonthly) * 10) / 10 : null,
    remaining: Math.max(0, target - current),
    goal,
    basis,
  };
}

// ─── Budgets ────────────────────────────────────────────────────────────────

/** The plan in effect for a period: its own plan or the latest earlier one (inherited). */
export function budgetFor(budgets: BudgetPlan[], period: PeriodKey): { plan: BudgetPlan | null; inherited: boolean } {
  const sorted = budgets.slice().sort((a, b) => (a.period < b.period ? -1 : 1));
  let found: BudgetPlan | null = null;
  for (const b of sorted) if (b.period <= period) found = b;
  return { plan: found, inherited: !!found && found.period !== period };
}

/** Consumption spending: expenses minus refunds. Transfers and card repayments are excluded. */
export function spendingTransactions(transactions: Transaction[], start: ISODate, end: ISODate): Transaction[] {
  return transactions.filter((t) => t.status === 'completed' && t.date >= start && t.date <= end && (t.type === 'expense' || t.type === 'refund'));
}

export function spendingByCategory(transactions: Transaction[], start: ISODate, end: ISODate): Record<string, Minor> {
  const out: Record<string, Minor> = {};
  for (const t of spendingTransactions(transactions, start, end)) {
    const c = t.categoryId ?? 'other';
    out[c] = (out[c] ?? 0) + (t.type === 'refund' ? -t.amount : t.amount);
  }
  return out;
}

export interface BudgetLine {
  key: string;
  label: string;
  categoryId?: string;
  budget: Minor;
  spent: Minor;
  upcoming: Minor;
  projected: Minor | null;
  remaining: Minor;
  ratio: number;
  status: 'ok' | 'approaching' | 'over' | 'projected_over';
}

export interface BudgetReport {
  period: PeriodKey;
  start: ISODate;
  end: ISODate;
  plan: BudgetPlan | null;
  inherited: boolean;
  overall: BudgetLine | null;
  essential: BudgetLine | null;
  discretionary: BudgetLine | null;
  categories: BudgetLine[];
  unbudgetedSpent: Minor;
  elapsedShare: number;
}

const APPROACHING = 0.85;

function line(key: string, label: string, budget: Minor, spent: Minor, upcoming: Minor, projected: Minor | null, categoryId?: string): BudgetLine {
  const ratio = budget > 0 ? spent / budget : spent > 0 ? Infinity : 0;
  let status: BudgetLine['status'] = 'ok';
  if (spent > budget) status = 'over';
  else if (projected != null && projected > budget) status = 'projected_over';
  else if (ratio >= APPROACHING) status = 'approaching';
  return { key, label, budget, spent, upcoming, projected, remaining: budget - spent, ratio, status, categoryId };
}

/**
 * Budget performance for a period. "Spent" comes from completed transactions; "upcoming"
 * from scheduled bills still due this period. The projection adds upcoming bills and, for
 * spending that is not scheduled, extends the pace so far over the days remaining.
 */
export function budgetReport(data: FinanceData, period: PeriodKey, today: ISODate): BudgetReport {
  const { start, end } = periodRange(period, data.prefs.monthStartDay);
  const { plan, inherited } = budgetFor(data.budgets, period);
  const spent = spendingByCategory(data.transactions, start, end);
  const cats = new Map(data.categories.map((c) => [c.id, c]));
  const isCurrent = today >= start && today <= end;
  const isFuture = today < start;
  const totalDays = diffDays(end, start) + 1;
  const elapsed = isCurrent ? diffDays(today, start) + 1 : isFuture ? 0 : totalDays;
  const elapsedShare = elapsed / totalDays;

  // Upcoming scheduled spending in the rest of the period, by category
  const upcomingByCat: Record<string, Minor> = {};
  const recurringSpentByCat: Record<string, Minor> = {};
  if (!isFuture && isCurrent) {
    const events = buildEvents(data, { start: today, end, mode: 'base' });
    for (const e of events) {
      if (e.liquidDelta >= 0 || e.kind === 'everyday' || e.group === 'savings' || e.group === 'debt') continue;
      const c = e.categoryId ?? 'other';
      upcomingByCat[c] = (upcomingByCat[c] ?? 0) + e.amount;
    }
  }
  for (const t of spendingTransactions(data.transactions, start, end)) {
    if (t.link && t.link.kind === 'obligation') {
      const c = t.categoryId ?? 'other';
      recurringSpentByCat[c] = (recurringSpentByCat[c] ?? 0) + t.amount;
    }
  }
  const project = (catIds: string[] | null): Minor | null => {
    if (!isCurrent || elapsed < 3) return null;
    const ids = catIds ?? Object.keys({ ...spent, ...upcomingByCat });
    let total = 0;
    for (const id of ids) {
      const s = spent[id] ?? 0;
      const rec = recurringSpentByCat[id] ?? 0;
      const variable = Math.max(0, s - rec);
      total += s + (upcomingByCat[id] ?? 0) + roundMinor((variable / elapsed) * (totalDays - elapsed));
    }
    return total;
  };
  const sumIds = (ids: string[], src: Record<string, Minor>) => ids.reduce((s, id) => s + (src[id] ?? 0), 0);
  const allIds = Array.from(new Set([...Object.keys(spent), ...Object.keys(upcomingByCat)]));
  const essentialIds = allIds.filter((id) => cats.get(id)?.essential);
  const discretionaryIds = allIds.filter((id) => !cats.get(id)?.essential);

  const categories: BudgetLine[] = [];
  let budgetedIds = new Set<string>();
  if (plan) {
    for (const [cid, amount] of Object.entries(plan.categories)) {
      budgetedIds.add(cid);
      categories.push(line(cid, cats.get(cid)?.name ?? cid, amount, spent[cid] ?? 0, upcomingByCat[cid] ?? 0, project([cid]), cid));
    }
  }
  const totalSpent = Object.values(spent).reduce((s, v) => s + v, 0);
  const unbudgetedSpent = Object.entries(spent).filter(([k]) => !budgetedIds.has(k)).reduce((s, [, v]) => s + v, 0);
  const overall = plan?.overall ? line('overall', 'Overall spending', plan.overall, totalSpent, sumIds(allIds, upcomingByCat), project(null)) : null;
  const essential = plan?.essential ? line('essential', 'Essential', plan.essential, sumIds(essentialIds, spent), sumIds(essentialIds, upcomingByCat), project(essentialIds)) : null;
  const discretionary = plan?.discretionary ? line('discretionary', 'Discretionary', plan.discretionary, sumIds(discretionaryIds, spent), sumIds(discretionaryIds, upcomingByCat), project(discretionaryIds)) : null;
  categories.sort((a, b) => b.ratio - a.ratio);
  return { period, start, end, plan, inherited, overall, essential, discretionary, categories, unbudgetedSpent, elapsedShare };
}

// ─── Upcoming obligations ───────────────────────────────────────────────────

export interface UpcomingItem {
  key: string;
  date: ISODate;
  occurrence: ISODate;
  label: string;
  amount: Minor;
  kind: 'bill' | 'subscription' | 'debt' | 'income' | 'savings' | 'scheduled';
  sourceType: 'obligation' | 'debt' | 'income' | 'goal' | 'transaction';
  sourceId: string;
  overdue: boolean;
  status: 'overdue' | 'due_today' | 'upcoming';
  accountId?: string;
  categoryId?: string | null;
  estimate?: boolean;
}

export function upcomingItems(data: FinanceData, today: ISODate, days = 30, opts: { includeIncome?: boolean } = {}): UpcomingItem[] {
  const events = buildEvents(data, { start: today, end: addDays(today, days), mode: 'optimistic' });
  const out: UpcomingItem[] = [];
  for (const e of events) {
    if (e.kind === 'everyday') continue;
    if (e.group === 'income' && !opts.includeIncome) continue;
    const st = e.source.type;
    if (st !== 'obligation' && st !== 'debt' && st !== 'income' && st !== 'goal' && st !== 'transaction') continue;
    const occ = e.source.occurrence ?? e.date;
    out.push({
      key: e.id,
      date: e.date,
      occurrence: occ,
      label: e.label,
      amount: e.amount,
      kind: e.kind === 'subscription' ? 'subscription' : e.kind === 'debt' ? 'debt' : e.group === 'income' ? 'income' : e.group === 'savings' ? 'savings' : st === 'transaction' ? 'scheduled' : 'bill',
      sourceType: st,
      sourceId: e.source.id,
      overdue: !!e.overdue || occ < today,
      status: occ < today ? 'overdue' : occ === today ? 'due_today' : 'upcoming',
      accountId: accountFor(data, st, e.source.id),
      categoryId: e.categoryId,
      estimate: e.estimate,
    });
  }
  return out;
}

function accountFor(data: FinanceData, st: string, id: string): string | undefined {
  if (st === 'obligation') return data.obligations.find((o) => o.id === id)?.accountId;
  if (st === 'debt') return data.debts.find((d) => d.id === id)?.paymentAccountId;
  if (st === 'income') return data.incomes.find((i) => i.id === id)?.accountId;
  if (st === 'goal') {
    const g = data.goals.find((x) => x.id === id);
    return g?.contribution?.sourceAccountId ?? g?.accountId;
  }
  if (st === 'transaction') return data.transactions.find((t) => t.id === id)?.accountId;
  return undefined;
}

/** Past income occurrences not recorded as received (within the overdue window). */
export function missingIncome(data: FinanceData, today: ISODate): { incomeId: string; name: string; date: ISODate; amount: Minor }[] {
  const since = overdueSince(data, today);
  const out: { incomeId: string; name: string; date: ISODate; amount: Minor }[] = [];
  for (const inc of data.incomes) {
    if (!inc.active || inc.certainty === 'uncertain') continue;
    const settled = settledOccurrences(data.transactions, 'income', inc.id);
    const skipped = new Set(inc.skipped ?? []);
    for (const d of occurrences(inc.schedule, since, addDays(today, -1))) {
      if (!settled.has(d) && !skipped.has(d)) out.push({ incomeId: inc.id, name: inc.name, date: d, amount: incomeAmountOn(inc, d) });
    }
  }
  return out;
}

// ─── Income & spending summaries ────────────────────────────────────────────

export function monthlyIncomeEstimate(data: FinanceData, mode: 'confirmed' | 'expected' | 'all' = 'expected'): Minor {
  let total = 0;
  for (const i of data.incomes) {
    if (!i.active) continue;
    if (mode === 'confirmed' && i.certainty !== 'confirmed') continue;
    if (mode === 'expected' && i.certainty === 'uncertain') continue;
    if (i.schedule.frequency === 'once') continue;
    total += monthlyEquivalent(i.amount, i.schedule);
  }
  return roundMinor(total);
}

export function monthlyObligations(data: FinanceData): { bills: Minor; subscriptions: Minor; debt: Minor; savings: Minor; everyday: Minor; essential: Minor; discretionary: Minor } {
  let bills = 0;
  let subscriptions = 0;
  let essential = data.prefs.everydayEssential;
  let discretionary = data.prefs.everydayDiscretionary;
  for (const o of data.obligations) {
    if (!o.active || o.schedule.frequency === 'once') continue;
    const m = monthlyEquivalent(o.amount, o.schedule);
    if (o.kind === 'subscription') subscriptions += m;
    else bills += m;
    if (o.essential) essential += m;
    else discretionary += m;
  }
  let debt = 0;
  for (const d of data.debts) {
    const m = monthlyEquivalent(d.paymentAmount, d.schedule);
    debt += m;
    essential += m;
  }
  let savings = 0;
  for (const g of data.goals) if (!g.archived && g.contribution && g.allocated < g.target) savings += monthlyEquivalent(g.contribution.amount, g.contribution.schedule);
  return {
    bills: roundMinor(bills),
    subscriptions: roundMinor(subscriptions),
    debt: roundMinor(debt),
    savings: roundMinor(savings),
    everyday: data.prefs.everydayEssential + data.prefs.everydayDiscretionary,
    essential: roundMinor(essential),
    discretionary: roundMinor(discretionary),
  };
}

export interface PeriodActuals {
  period: PeriodKey;
  start: ISODate;
  end: ISODate;
  income: Minor;
  spending: Minor;
  debtPayments: Minor;
  savings: Minor;
  investments: Minor;
  net: Minor;
  byCategory: Record<string, Minor>;
  essential: Minor;
  discretionary: Minor;
  subscriptions: Minor;
  recurring: Minor;
}

/**
 * Actual results for a period from completed transactions.
 * - Income: income transactions.
 * - Spending: expenses minus refunds (card purchases count here, once).
 * - Debt payments: loan payments; card repayments are transfers and are not spending.
 * - Savings and investments: transfers to your own accounts (not spending).
 * - Net cash flow = income − spending − loan payments.
 */
export function periodActuals(data: FinanceData, period: PeriodKey): PeriodActuals {
  const { start, end } = periodRange(period, data.prefs.monthStartDay);
  const cats = new Map<string, Category>(data.categories.map((c) => [c.id, c]));
  const subs = new Set(data.obligations.filter((o) => o.kind === 'subscription').map((o) => o.id));
  const r: PeriodActuals = { period, start, end, income: 0, spending: 0, debtPayments: 0, savings: 0, investments: 0, net: 0, byCategory: {}, essential: 0, discretionary: 0, subscriptions: 0, recurring: 0 };
  const accounts = new Map(data.accounts.map((a) => [a.id, a]));
  for (const t of data.transactions) {
    if (t.status !== 'completed' || t.date < start || t.date > end) continue;
    switch (t.type) {
      case 'income':
        r.income += t.amount;
        break;
      case 'expense':
      case 'refund': {
        const v = t.type === 'refund' ? -t.amount : t.amount;
        r.spending += v;
        const c = t.categoryId ?? 'other';
        r.byCategory[c] = (r.byCategory[c] ?? 0) + v;
        if (cats.get(c)?.essential) r.essential += v;
        else r.discretionary += v;
        if (t.link?.kind === 'obligation') {
          r.recurring += v;
          if (subs.has(t.link.sourceId)) r.subscriptions += v;
        } else if (c === 'subscriptions') r.subscriptions += v;
        break;
      }
      case 'debt_payment': {
        const to = t.toAccountId ? accounts.get(t.toAccountId) : undefined;
        if (to?.type === 'credit_card') break; // card repayment: the purchases were already counted
        r.debtPayments += t.amount;
        break;
      }
      case 'savings_transfer':
        r.savings += t.amount;
        break;
      case 'investment_contribution':
        r.investments += t.amount;
        break;
    }
  }
  r.net = r.income - r.spending - r.debtPayments;
  return r;
}

export function recentPeriods(today: ISODate, count: number, startDay = 1, includeCurrent = true): PeriodKey[] {
  const cur = periodOf(today, startDay);
  const out: PeriodKey[] = [];
  for (let i = count - (includeCurrent ? 1 : 0); i >= (includeCurrent ? 0 : 1); i--) out.push(addMonths(`${cur}-01`, -i).slice(0, 7));
  return out;
}

export function nextPayday(data: FinanceData, today: ISODate): { date: ISODate; name: string; amount: Minor } | null {
  let best: { date: ISODate; name: string; amount: Minor } | null = null;
  for (const i of data.incomes) {
    if (!i.active || i.certainty === 'uncertain') continue;
    const settled = settledOccurrences(data.transactions, 'income', i.id);
    let d = nextOccurrence(i.schedule, today);
    let guard = 0;
    while (d && settled.has(d) && guard++ < 50) d = nextOccurrence(i.schedule, addDays(d, 1));
    if (d && (!best || d < best.date)) best = { date: d, name: i.name, amount: incomeAmountOn(i, d) };
  }
  return best;
}

export function liquidAccountIds(data: FinanceData): string[] {
  return data.accounts.filter(isLiquidAccount).map((a) => a.id);
}

export { accountBalances };
export type { ForecastEvent };
