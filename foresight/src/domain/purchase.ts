import { accountBalances, cashPosition, isLiquidAccount } from './balances';
import { addDays, addMonths, diffDays, formatDate, ISODate, maxDate, minDate, monthKey } from './dates';
import { buildEvents, ForecastEvent, ForecastMode, ForecastResult, runForecast } from './forecast';
import { formatMoney, Minor, roundMinor, splitEvenly } from './money';
import { monthlyEquivalent, occurrences, Schedule } from './schedule';
import type { AffordabilityRules, FinanceData, InstallmentFrequency, PurchaseInput } from './types';
import { DEFAULT_AFFORDABILITY } from './defaults';

// ─── Payment schedule ───────────────────────────────────────────────────────

export interface PurchasePayment {
  date: ISODate;
  amount: Minor;
  kind: 'upfront' | 'down' | 'installment' | 'fee' | 'cost' | 'recurring' | 'ownership';
  label: string;
  interest?: Minor;
}

export interface PurchasePlan {
  valid: boolean;
  missing: string[];
  warnings: string[];
  payments: PurchasePayment[];
  price: Minor;
  /** Interest plus financing fees. Null when it cannot be determined. */
  financingCost: Minor | null;
  /** Typical recurring payment (installment or subscription), monthly-equivalent where relevant. */
  periodicPayment: Minor | null;
  periodicLabel: string | null;
  /** Price + financing cost + extra one-time costs + recurring costs within the evaluated horizon. */
  totalCommitment: Minor;
  installmentTotal: Minor;
  lastPaymentDate: ISODate;
  /** Generated installments before user edits (to show differences). */
  generatedInstallments: Minor[];
  installmentsMatchTotal: boolean;
}

const FREQ_SCHEDULE: Record<InstallmentFrequency, Schedule['frequency']> = {
  weekly: 'weekly',
  biweekly: 'biweekly',
  monthly: 'monthly',
};
const PERIODS: Record<InstallmentFrequency, number> = { weekly: 52, biweekly: 26, monthly: 12 };

export const METHOD_LABELS: Record<PurchaseInput['method'], string> = {
  upfront: 'Pay in full',
  installments: 'Interest-free installments',
  financed: 'Financing with interest',
  partial: 'Down payment + installments',
  recurring: 'Recurring payment',
  custom: 'Custom schedule',
};

/** Level payment for an amortizing loan, rounded up to the cent. */
export function amortizedPayment(principal: Minor, apr: number, periods: number, perYear: number): Minor {
  if (periods <= 0) return 0;
  const r = apr / 100 / perYear;
  if (r === 0) return Math.ceil(principal / periods);
  const p = (principal * r) / (1 - Math.pow(1 + r, -periods));
  return Math.ceil(p - 1e-9);
}

/** Amortization schedule whose final payment clears the balance exactly. */
export function amortize(principal: Minor, apr: number, count: number, perYear: number): { amount: Minor; interest: Minor }[] {
  const pay = amortizedPayment(principal, apr, count, perYear);
  const r = apr / 100 / perYear;
  let bal = principal;
  const out: { amount: Minor; interest: Minor }[] = [];
  for (let i = 0; i < count; i++) {
    const interest = roundMinor(bal * r);
    const amount = i === count - 1 ? bal + interest : Math.min(pay, bal + interest);
    bal = bal + interest - amount;
    out.push({ amount, interest });
  }
  return out;
}

export function buildPurchasePlan(input: PurchaseInput, horizonEnd?: ISODate): PurchasePlan {
  const missing: string[] = [];
  const warnings: string[] = [];
  const payments: PurchasePayment[] = [];
  const price = input.price ?? 0;
  if (!input.name?.trim()) missing.push('a name');
  if (input.price == null || input.price <= 0) missing.push('the price');
  if (!input.date) missing.push('the purchase date');
  let financingCost: Minor | null = 0;
  let periodicPayment: Minor | null = null;
  let periodicLabel: string | null = null;
  let generatedInstallments: Minor[] = [];
  let installmentTotal = 0;
  let installmentsMatchTotal = true;
  const fees = Math.max(0, input.fees ?? 0);
  const extra = Math.max(0, input.extraCosts ?? 0);
  const date = input.date;

  const needsInstallments = input.method === 'installments' || input.method === 'financed' || input.method === 'partial';
  const count = Math.max(0, Math.floor(input.installmentCount ?? 0));
  const freq = input.installmentFrequency ?? 'monthly';
  if (needsInstallments && count < 1) missing.push('the number of installments');

  if (input.method === 'upfront') {
    if (price > 0) payments.push({ date, amount: price, kind: 'upfront', label: 'Full payment' });
  } else if (needsInstallments && count >= 1 && price > 0) {
    const down = input.method === 'installments' ? Math.max(0, input.upfront ?? 0) : Math.max(0, input.upfront ?? 0);
    if (down > price) missing.push('a down payment no larger than the price');
    const financed = Math.max(0, price - down);
    if (down > 0) payments.push({ date, amount: down, kind: 'down', label: 'Down payment' });
    const first = input.firstPaymentDate ?? (input.method === 'installments' && down === 0 ? date : addMonths(date, 1));
    const sched: Schedule = { frequency: FREQ_SCHEDULE[freq], start: first };
    const dates = occurrences(sched, first, addMonths(first, 12 * 40)).slice(0, count);
    let amounts: { amount: Minor; interest: Minor }[] = [];
    const interestBearing = input.method === 'financed' || (input.method === 'partial' && (input.apr ?? 0) > 0);
    if (interestBearing) {
      if (input.apr != null && input.apr >= 0) {
        amounts = amortize(financed, input.apr, count, PERIODS[freq]);
        financingCost = amounts.reduce((s, a) => s + a.interest, 0) + fees;
      } else if (input.financingCostOverride != null && input.financingCostOverride >= 0) {
        const parts = splitEvenly(financed + input.financingCostOverride, count);
        amounts = parts.map((p) => ({ amount: p, interest: 0 }));
        financingCost = input.financingCostOverride + fees;
        warnings.push('Interest is spread evenly across payments because the APR is not known.');
      } else {
        missing.push('the interest rate (APR) or the total financing cost');
        financingCost = null;
      }
    } else {
      amounts = splitEvenly(financed, count).map((p) => ({ amount: p, interest: 0 }));
      financingCost = fees;
    }
    generatedInstallments = amounts.map((a) => a.amount);
    const overrides = input.scheduleOverrides ?? {};
    const finalAmounts = amounts.map((a, i) => (overrides[i] != null ? overrides[i] : a.amount));
    installmentTotal = finalAmounts.reduce((s, a) => s + a, 0);
    const expectedTotal = generatedInstallments.reduce((s, a) => s + a, 0);
    installmentsMatchTotal = installmentTotal === expectedTotal;
    if (!installmentsMatchTotal)
      warnings.push(`Edited installments total ${formatMoney(installmentTotal)}, which differs from the ${formatMoney(expectedTotal)} owed by ${formatMoney(Math.abs(installmentTotal - expectedTotal))}.`);
    dates.forEach((d, i) => {
      if (finalAmounts[i] != null && finalAmounts[i] > 0)
        payments.push({ date: d, amount: finalAmounts[i], kind: 'installment', label: `Installment ${i + 1} of ${count}`, interest: amounts[i]?.interest });
    });
    periodicPayment = finalAmounts[0] ?? null;
    periodicLabel = freq === 'monthly' ? 'per month' : freq === 'biweekly' ? 'every 2 weeks' : 'per week';
    if (fees > 0) payments.push({ date, amount: fees, kind: 'fee', label: 'Financing fees' });
  } else if (input.method === 'recurring') {
    if (price > 0) {
      const months = input.recurringMonths && input.recurringMonths > 0 ? input.recurringMonths : null;
      const end = months ? addMonths(date, months - 1) : horizonEnd ?? addMonths(date, 12);
      for (const d of occurrences({ frequency: 'monthly', start: date }, date, end)) payments.push({ date: d, amount: price, kind: 'recurring', label: 'Monthly payment' });
      periodicPayment = price;
      periodicLabel = 'per month';
      if (!months) warnings.push('No end date: payments are evaluated through the end of the forecast.');
    }
  } else if (input.method === 'custom') {
    const sched = (input.customSchedule ?? []).filter((p) => p.amount > 0 && p.date);
    if (!sched.length) missing.push('at least one scheduled payment');
    sched.forEach((p, i) => payments.push({ date: p.date, amount: p.amount, kind: 'installment', label: `Payment ${i + 1}` }));
    installmentTotal = sched.reduce((s, p) => s + p.amount, 0);
    if (price > 0 && installmentTotal < price) warnings.push(`Scheduled payments (${formatMoney(installmentTotal)}) are less than the price (${formatMoney(price)}).`);
    financingCost = Math.max(0, installmentTotal - price) + fees;
    if (fees > 0) payments.push({ date, amount: fees, kind: 'fee', label: 'Fees' });
    periodicPayment = sched[1]?.amount ?? sched[0]?.amount ?? null;
    periodicLabel = 'per payment';
  }

  if (extra > 0) payments.push({ date, amount: extra, kind: 'cost', label: 'Additional one-time costs' });
  if (input.recurringCost && input.recurringCost.amount > 0) {
    const rc = input.recurringCost;
    const start = date;
    const end = rc.months ? addMonths(start, rc.months) : horizonEnd ?? addMonths(start, 12);
    const freqSched: Schedule = { frequency: rc.frequency === 'weekly' ? 'weekly' : rc.frequency === 'annually' ? 'annually' : 'monthly', start: rc.frequency === 'annually' ? start : addMonths(start, rc.frequency === 'monthly' ? 1 : 0) };
    if (rc.frequency === 'weekly') freqSched.start = addDays(start, 7);
    for (const d of occurrences(freqSched, start, end)) payments.push({ date: d, amount: rc.amount, kind: 'ownership', label: 'Ownership cost' });
  }

  payments.sort((a, b) => (a.date < b.date ? -1 : 1));
  const totalCommitment = payments.reduce((s, p) => s + p.amount, 0);
  const lastPaymentDate = payments.length ? payments[payments.length - 1].date : date;
  return {
    valid: missing.length === 0,
    missing,
    warnings,
    payments,
    price,
    financingCost,
    periodicPayment,
    periodicLabel,
    totalCommitment,
    installmentTotal,
    lastPaymentDate,
    generatedInstallments,
    installmentsMatchTotal,
  };
}

/** Purchase payments as forecast events. Purchases charged to a credit card count when charged. */
export function purchaseEvents(data: FinanceData, input: PurchaseInput, plan: PurchasePlan, idPrefix = 'sim'): ForecastEvent[] {
  const acc = data.accounts.find((a) => a.id === input.accountId);
  const fromInvestment = acc && !isLiquidAccount(acc) && acc.type !== 'credit_card';
  return plan.payments.map((p, i) => ({
    id: `${idPrefix}:${i}:${p.date}`,
    date: p.date,
    label: `${input.name || 'Purchase'} · ${p.label}`,
    kind: 'purchase' as const,
    group: 'oneTime' as const,
    source: { type: 'simulation' as const, id: idPrefix },
    amount: p.amount,
    liquidDelta: fromInvestment ? 0 : -p.amount,
    protectedDelta: 0,
    netWorthDelta: -p.amount,
    categoryId: input.categoryId ?? 'shopping',
    essential: false,
  }));
}

// ─── Affordability ──────────────────────────────────────────────────────────

export type Verdict = 'comfortable' | 'affordable' | 'stretch' | 'high_risk' | 'not_affordable' | 'insufficient_data';

export const VERDICT_ORDER: Verdict[] = ['comfortable', 'affordable', 'stretch', 'high_risk', 'not_affordable', 'insufficient_data'];

export const VERDICT_LABELS: Record<Verdict, string> = {
  comfortable: 'Comfortable',
  affordable: 'Affordable',
  stretch: 'Stretch',
  high_risk: 'High risk',
  not_affordable: 'Not affordable',
  insufficient_data: 'Insufficient data',
};

/** Plain definitions shown in the app, matching the rules in `classify`. */
export const VERDICT_RULES: Record<Verdict, string> = {
  comfortable: 'Keeps your reserve and savings intact, creates no funding gap, and leaves a meaningful buffer of available cash.',
  affordable: 'Keeps your reserve and savings intact and creates no funding gap, but leaves a smaller buffer.',
  stretch: 'Can be paid for without touching savings, but your cash would drop below your minimum reserve.',
  high_risk: 'Only works by using money set aside for goals or emergencies, or by relying on income that is not confirmed.',
  not_affordable: 'Creates a funding gap: your cash would run out under the selected assumptions.',
  insufficient_data: 'Important details are missing, so a meaningful assessment is not possible.',
};

export function verdictRank(v: Verdict): number {
  return VERDICT_ORDER.indexOf(v);
}

export interface SituationFacts {
  /** Lowest values with dates over the horizon. */
  liquidMin: Minor;
  liquidMinDate: ISODate;
  unallocatedMin: Minor;
  availableMin: Minor;
  availableMinDate: ISODate;
  gapStart: ISODate | null;
  protectedStart: ISODate | null;
  reserveStart: ISODate | null;
  reserveDays: number;
  breachMonths: string[];
  gapMonths: string[];
}

function facts(f: ForecastResult): SituationFacts {
  const m = f.metrics;
  return {
    liquidMin: m.liquid.min,
    liquidMinDate: m.liquid.minDate,
    unallocatedMin: m.unallocated.min,
    availableMin: m.available.min,
    availableMinDate: m.available.minDate,
    gapStart: m.liquid.firstBreach,
    protectedStart: m.unallocated.firstBreach,
    reserveStart: m.available.firstBreach,
    reserveDays: m.available.breachDays,
    breachMonths: f.months.filter((x) => x.lowAvailable < 0).map((x) => x.period),
    gapMonths: f.months.filter((x) => x.low < 0).map((x) => x.period),
  };
}

export interface Reason {
  tone: 'positive' | 'neutral' | 'warning' | 'negative';
  text: string;
}

export interface AffordabilityResult {
  verdict: Verdict;
  plan: PurchasePlan;
  horizonEnd: ISODate;
  mode: ForecastMode;
  baseline: ForecastResult;
  withPurchase: ForecastResult;
  baselineFacts: SituationFacts;
  purchaseFacts: SituationFacts;
  /** Problems already present without the purchase. */
  baselineIssues: Reason[];
  reasons: Reason[];
  summary: string;
  immediateImpact: Minor;
  availableNow: Minor;
  monthsAffected: string[];
  reliesOnUncertainIncome: boolean;
  /** Under conservative assumptions the baseline already has this problem. */
  conservativeBaselineIssue: 'gap' | 'protected' | null;
  goalsAtRisk: { id: string; name: string; amount: Minor }[];
  obligationsAtRisk: number;
  confidence: 'high' | 'medium' | 'low';
  confidenceNotes: string[];
  comfortBuffer: Minor;
}

export interface EvaluateOptions {
  today: ISODate;
  mode?: ForecastMode;
  rules?: AffordabilityRules;
  /** Precomputed baseline events for the horizon, to speed up repeated evaluations. */
  cache?: EvaluationCache;
  /** Skip text generation and secondary checks (used by searches). */
  fast?: boolean;
  /** Extra horizon end override. */
  horizonEnd?: ISODate;
}

export interface EvaluationCache {
  key: string;
  events: Map<string, ForecastEvent[]>;
  results: Map<string, ForecastResult>;
}

export function createCache(): EvaluationCache {
  return { key: '', events: new Map(), results: new Map() };
}

export function monthlyEssentialSpending(data: FinanceData): Minor {
  let total = data.prefs.everydayEssential;
  for (const o of data.obligations) if (o.active && o.essential) total += monthlyEquivalent(o.amount, o.schedule);
  for (const d of data.debts) total += monthlyEquivalent(d.paymentAmount, d.schedule);
  return roundMinor(total);
}

export function evaluationHorizon(input: PurchaseInput, plan: PurchasePlan, today: ISODate, rules: AffordabilityRules): ISODate {
  const minEnd = addMonths(today, Math.max(1, rules.minHorizonMonths));
  const coverEnd = addMonths(maxDate(plan.lastPaymentDate, input.date || today), 1);
  return minDate(maxDate(minEnd, coverEnd), addMonths(today, 36));
}

function baseRun(data: FinanceData, start: ISODate, end: ISODate, mode: ForecastMode, cache?: EvaluationCache): { events: ForecastEvent[]; result: ForecastResult } {
  const key = `${start}|${end}|${mode}`;
  let events = cache?.events.get(key);
  if (!events) {
    events = buildEvents(data, { start, end, mode });
    cache?.events.set(key, events);
  }
  let result = cache?.results.get(key);
  if (!result) {
    result = runFrom(data, events, start, end, mode);
    cache?.results.set(key, result);
  }
  return { events, result };
}

function runFrom(data: FinanceData, events: ForecastEvent[], start: ISODate, end: ISODate, mode: ForecastMode): ForecastResult {
  const pos = cashPosition(data);
  return runForecast(events, {
    start,
    end,
    mode,
    startingLiquid: pos.liquid,
    startingProtected: pos.protected,
    reserve: data.prefs.minReserve,
    monthStartDay: data.prefs.monthStartDay,
  });
}

/** Worse means it newly goes below zero, or goes deeper below zero than the baseline did. */
function worse(scenarioMin: Minor, baselineMin: Minor): boolean {
  return scenarioMin < 0 && scenarioMin < baselineMin;
}

/**
 * Deterministic affordability classification.
 * 1. Not affordable – a funding gap (liquid cash below zero) appears or deepens.
 * 2. High risk – cash stays positive only by using protected goal/emergency money, or the
 *    purchase passes only because uncertain income is included.
 * 3. Stretch – available cash falls below the minimum reserve (or deeper than baseline).
 * 4. Comfortable – no breach and the lowest remaining available cash is at least the comfort
 *    buffer: the larger of a share of the baseline minimum (default 65%, i.e. the purchase uses
 *    at most about a third of your cushion) and a small floor of essential spending (0.1 months).
 * 5. Affordable – otherwise.
 */
export function classify(base: SituationFacts, withP: SituationFacts, conservativeFails: boolean, comfortBuffer: Minor): Verdict {
  if (worse(withP.liquidMin, base.liquidMin)) return 'not_affordable';
  if (worse(withP.unallocatedMin, base.unallocatedMin)) return 'high_risk';
  if (conservativeFails) return 'high_risk';
  if (worse(withP.availableMin, base.availableMin)) return 'stretch';
  if (withP.availableMin >= comfortBuffer) return 'comfortable';
  return 'affordable';
}

export function evaluatePurchase(data: FinanceData, input: PurchaseInput, opts: EvaluateOptions): AffordabilityResult {
  const rules = opts.rules ?? data.prefs.affordability ?? DEFAULT_AFFORDABILITY;
  const mode = opts.mode ?? data.prefs.forecastMode;
  const today = opts.today;
  const prelim = buildPurchasePlan(input);
  const end = opts.horizonEnd ?? evaluationHorizon(input, prelim, today, rules);
  const plan = buildPurchasePlan(input, end);
  const { events: baseEvents, result: baseline } = baseRun(data, today, end, mode, opts.cache);
  const pEvents = purchaseEvents(data, input, plan);
  const withPurchase = runFrom(data, baseEvents.concat(pEvents), today, end, mode);
  const bf = facts(baseline);
  const pf = facts(withPurchase);
  const essentialMonthly = monthlyEssentialSpending(data);
  const comfortBuffer = Math.max(roundMinor(essentialMonthly * rules.comfortableEssentialMonths), roundMinor(Math.max(0, bf.availableMin) * rules.comfortableShareOfBaseline), 1);

  const hasLiquid = data.accounts.some((a) => isLiquidAccount(a));
  const insufficient: string[] = [...plan.missing];
  if (!hasLiquid) insufficient.push('at least one cash account with a balance');
  if (input.date && input.date < today) insufficient.push('a purchase date that is today or later');

  // Does the result depend on income that is not confirmed?
  let conservativeFails = false;
  let conservativeBaselineIssue: 'gap' | 'protected' | null = null;
  if (!opts.fast && mode !== 'conservative' && insufficient.length === 0) {
    const c = baseRun(data, today, end, 'conservative', opts.cache);
    const cWith = runFrom(data, c.events.concat(pEvents), today, end, 'conservative');
    const cbf = facts(c.result);
    const cpf = facts(cWith);
    // Only a problem the purchase newly creates counts; problems already present under
    // conservative assumptions are reported as baseline issues instead.
    const creates = (scen: Minor, base: Minor) => scen < 0 && base >= 0;
    conservativeFails = (creates(cpf.liquidMin, cbf.liquidMin) || creates(cpf.unallocatedMin, cbf.unallocatedMin)) && !(worse(pf.liquidMin, bf.liquidMin) || worse(pf.unallocatedMin, bf.unallocatedMin));
    conservativeBaselineIssue = cbf.unallocatedMin < 0 ? (cbf.liquidMin < 0 ? 'gap' : 'protected') : null;
  }

  const verdict: Verdict = insufficient.length ? 'insufficient_data' : classify(bf, pf, conservativeFails, comfortBuffer);
  const pos = cashPosition(data);
  const dayOf = (f: ForecastResult, d: ISODate) => f.days.find((x) => x.date === d);
  const purchaseDay = input.date && input.date >= today ? input.date : today;
  const baseDay = dayOf(baseline, purchaseDay);
  const withDay = dayOf(withPurchase, purchaseDay);
  const immediateImpact = baseDay && withDay ? withDay.available - baseDay.available : 0;
  const monthsAffected = Array.from(new Set(plan.payments.map((p) => monthKey(p.date))));

  const result: AffordabilityResult = {
    verdict,
    plan,
    horizonEnd: end,
    mode,
    baseline,
    withPurchase,
    baselineFacts: bf,
    purchaseFacts: pf,
    baselineIssues: [],
    reasons: [],
    summary: '',
    immediateImpact,
    availableNow: pos.available,
    monthsAffected,
    reliesOnUncertainIncome: conservativeFails,
    conservativeBaselineIssue,
    goalsAtRisk: [],
    obligationsAtRisk: 0,
    confidence: 'high',
    confidenceNotes: [],
    comfortBuffer,
  };
  if (opts.fast) return result;

  // Goals at risk: protected money needed to cover the shortfall, lowest priority first.
  const shortfall = Math.max(0, -pf.unallocatedMin) - Math.max(0, -bf.unallocatedMin);
  if (shortfall > 0) {
    const order = { low: 0, medium: 1, high: 2 } as const;
    let left = shortfall;
    const goals = data.goals.filter((g) => !g.archived && g.allocated > 0).sort((a, b) => (a.isEmergencyFund ? 1 : 0) - (b.isEmergencyFund ? 1 : 0) || order[a.priority] - order[b.priority]);
    for (const g of goals) {
      if (left <= 0) break;
      const take = Math.min(left, g.allocated);
      result.goalsAtRisk.push({ id: g.id, name: g.name, amount: take });
      left -= take;
    }
  }
  // Obligations that fall due while cash is below zero
  result.obligationsAtRisk = withPurchase.days.filter((d) => d.low < 0 && !(dayOf(baseline, d.date)?.low! < 0)).reduce((n, d) => n + d.eventIdx.filter((i) => withPurchase.events[i].liquidDelta < 0 && withPurchase.events[i].kind !== 'purchase').length, 0);

  // Confidence
  const notes: string[] = [];
  if (!data.incomes.some((i) => i.active)) notes.push('No income is recorded, so the forecast reflects only current balances and known costs.');
  if (!data.obligations.length && !data.prefs.everydayEssential && !data.prefs.everydayDiscretionary) notes.push('No recurring bills or everyday spending estimate are recorded.');
  if (data.incomes.some((i) => i.active && i.certainty !== 'confirmed') && mode !== 'conservative') notes.push('Includes income that is expected but not confirmed.');
  if (plan.warnings.length) notes.push(...plan.warnings);
  if (data.debts.some((d) => d.interestModel === 'unknown')) notes.push('Some debts have unknown interest terms.');
  result.confidenceNotes = notes;
  result.confidence = notes.length >= 3 || !data.incomes.length ? 'low' : notes.length ? 'medium' : 'high';

  const reasons = explain(data, result, input);
  result.reasons = reasons.reasons;
  result.baselineIssues = reasons.baselineIssues;
  result.summary = reasons.summary;
  return result;
}

function explain(data: FinanceData, r: AffordabilityResult, input: PurchaseInput): { reasons: Reason[]; baselineIssues: Reason[]; summary: string } {
  const cur = data.prefs.currency;
  const fmt = (m: Minor) => formatMoney(m, { currency: cur, style: data.prefs.numberFormat, cents: false });
  const fd = (d: ISODate) => formatDate(d, data.prefs.dateFormat, { year: false });
  const bf = r.baselineFacts;
  const pf = r.purchaseFacts;
  const reasons: Reason[] = [];
  const baselineIssues: Reason[] = [];
  if (r.verdict === 'insufficient_data') {
    const missing = [...r.plan.missing];
    if (!data.accounts.some(isLiquidAccount)) missing.push('a cash account');
    return { reasons: [{ tone: 'neutral', text: `Add ${missing.join(', ')} to get an assessment.` }], baselineIssues, summary: `More information is needed: ${missing.join(', ')}.` };
  }
  if (bf.gapStart) baselineIssues.push({ tone: 'negative', text: `Even without this purchase, your forecast shows a funding gap from ${fd(bf.gapStart)} (lowest ${fmt(bf.liquidMin)}).` });
  else if (bf.protectedStart) baselineIssues.push({ tone: 'warning', text: `Even without this purchase, your spending cash dips into money set aside for goals from ${fd(bf.protectedStart)}.` });
  else if (bf.reserveStart) baselineIssues.push({ tone: 'warning', text: `Even without this purchase, your available cash falls below your ${fmt(data.prefs.minReserve)} reserve from ${fd(bf.reserveStart)}.` });
  if (r.conservativeBaselineIssue && !bf.protectedStart && !bf.gapStart)
    baselineIssues.push({ tone: 'neutral', text: r.conservativeBaselineIssue === 'gap' ? 'If income that is not yet confirmed does not arrive, your plan would run short even without this purchase.' : 'If income that is not yet confirmed does not arrive, your plan would dip into savings even without this purchase.' });

  if (worse(pf.liquidMin, bf.liquidMin)) reasons.push({ tone: 'negative', text: `Your cash would run short by ${fmt(-pf.liquidMin)} around ${fd(pf.liquidMinDate)}.` });
  else reasons.push({ tone: 'positive', text: 'No funding gap is created over the forecast period.' });
  if (worse(pf.unallocatedMin, bf.unallocatedMin)) reasons.push({ tone: 'negative', text: `You would need ${fmt(-pf.unallocatedMin + Math.min(0, bf.unallocatedMin))} of money set aside for goals${r.goalsAtRisk.length ? ` (${r.goalsAtRisk.map((g) => g.name).join(', ')})` : ''}.` });
  else if (!worse(pf.liquidMin, bf.liquidMin)) reasons.push({ tone: 'positive', text: 'Your savings goals and emergency fund stay untouched.' });
  if (worse(pf.availableMin, bf.availableMin)) {
    const months = pf.breachMonths.filter((m) => !bf.breachMonths.includes(m)).length || pf.breachMonths.length;
    reasons.push({ tone: 'warning', text: `Available cash would fall below your ${fmt(data.prefs.minReserve)} reserve${months ? ` in ${months} month${months > 1 ? 's' : ''}` : ''}, lowest ${fmt(pf.availableMin)} on ${fd(pf.availableMinDate)}.` });
  } else {
    reasons.push({ tone: 'positive', text: `Your ${fmt(data.prefs.minReserve)} minimum reserve is preserved; the lowest available cash would be ${fmt(pf.availableMin)}.` });
  }
  if (r.reliesOnUncertainIncome) reasons.push({ tone: 'warning', text: 'It only works if income that is not yet confirmed arrives as expected.' });
  if (r.plan.financingCost && r.plan.financingCost > 0) reasons.push({ tone: 'neutral', text: `Financing adds ${fmt(r.plan.financingCost)} to the price.` });
  if (r.plan.periodicPayment && r.plan.payments.filter((p) => p.kind === 'installment').length > 1)
    reasons.push({ tone: 'neutral', text: `Payments of ${fmt(r.plan.periodicPayment)} ${r.plan.periodicLabel} run until ${fd(r.plan.lastPaymentDate)}.` });

  const name = input.name?.trim() || 'This purchase';
  let summary = '';
  switch (r.verdict) {
    case 'comfortable':
      summary = `${name} fits comfortably. Your reserve stays intact and you would still have at least ${fmt(pf.availableMin)} of available cash at the lowest point.`;
      break;
    case 'affordable':
      summary = `${name} is affordable under the current forecast, but it leaves a thinner cushion: available cash would bottom out at ${fmt(pf.availableMin)} on ${fd(pf.availableMinDate)}.`;
      break;
    case 'stretch':
      summary = `${name} is technically affordable, but your available cash would fall below your preferred reserve${pf.reserveStart ? ` from ${fd(pf.reserveStart)}` : ''}.`;
      break;
    case 'high_risk':
      summary = r.reliesOnUncertainIncome
        ? `${name} depends on income that is not yet confirmed. Without it, you would need to dip into savings or run short.`
        : `${name} would only be covered by using money set aside for your goals or emergencies.`;
      break;
    case 'not_affordable':
      summary = `${name} would create a funding gap of ${fmt(-pf.liquidMin)} around ${fd(pf.liquidMinDate)} under the current forecast.`;
      break;
  }
  return { reasons, baselineIssues, summary };
}

// ─── Searches ───────────────────────────────────────────────────────────────

export type TargetLevel = 'comfortable' | 'affordable' | 'stretch';

export function meets(v: Verdict, target: TargetLevel): boolean {
  return v !== 'insufficient_data' && verdictRank(v) <= verdictRank(target);
}

export interface MaxAffordableResult {
  status: 'ok' | 'none' | 'insufficient_data' | 'unbounded';
  amount: Minor;
  message: string;
  verdictAtMax?: Verdict;
}

/**
 * Largest price (rounded down to a whole currency unit) whose assessment meets the target
 * level, found by binary search. Affordability can only get worse as the price rises, so the
 * search is exact to one unit. The upper bound is all liquid cash plus all inflows over the
 * horizon (times the number of installments), beyond which no plan can be funded.
 */
export function maxAffordable(data: FinanceData, template: PurchaseInput, target: TargetLevel, opts: EvaluateOptions): MaxAffordableResult {
  const cache = opts.cache ?? createCache();
  const test: PurchaseInput = { ...template, name: template.name || 'Purchase', price: 100 };
  const probe = buildPurchasePlan(test);
  const missing = probe.missing.filter((m) => m !== 'the price');
  if (missing.length || !data.accounts.some(isLiquidAccount)) {
    return { status: 'insufficient_data', amount: 0, message: `Add ${missing.length ? missing.join(', ') : 'a cash account'} to calculate a maximum.` };
  }
  const rules = opts.rules ?? data.prefs.affordability ?? DEFAULT_AFFORDABILITY;
  const unit = 100;
  const evalAt = (price: Minor) => evaluatePurchase(data, { ...test, price, scheduleOverrides: null }, { ...opts, rules, cache, fast: target !== 'stretch' ? false : true }).verdict;
  // Use the same horizon for every probe.
  const end = evaluationHorizon(test, buildPurchasePlan({ ...test, price: 1_000_000 }), opts.today, rules);
  const evalFixed = (price: Minor) => evaluatePurchase(data, { ...test, price, scheduleOverrides: null }, { ...opts, rules, cache, horizonEnd: end }).verdict;
  void evalAt;
  const baseline = baseRun(data, opts.today, end, opts.mode ?? data.prefs.forecastMode, cache).result;
  const inflows = baseline.metrics.totalIn;
  const pos = cashPosition(data);
  const count = Math.max(1, template.installmentCount ?? 1);
  let hi = Math.max(0, pos.liquid + inflows) * count + unit;
  if (meets(evalFixed(unit), target) === false) {
    return {
      status: 'none',
      amount: 0,
      message:
        target === 'stretch'
          ? 'Your forecast has no room for this purchase on that date without using savings or running short.'
          : 'Your baseline forecast has no room above your reserve on that date. Try a later date or a lower reserve.',
    };
  }
  if (meets(evalFixed(hi), target)) return { status: 'unbounded', amount: hi, message: 'The forecast cannot set a meaningful limit for this payment structure.' };
  let lo = unit; // meets
  while (hi - lo > unit) {
    const mid = Math.floor((lo + hi) / 2 / unit) * unit;
    if (mid <= lo) break;
    if (meets(evalFixed(mid), target)) lo = mid;
    else hi = mid;
  }
  const v = evalFixed(lo);
  return { status: 'ok', amount: lo, message: '', verdictAtMax: v };
}

export interface EarliestDateResult {
  status: 'ok' | 'none' | 'insufficient_data' | 'today';
  date: ISODate | null;
  verdict?: Verdict;
  checkedUntil: ISODate;
  message: string;
}

/**
 * Earliest purchase date within the horizon whose assessment meets the target. Every day of
 * the first 90 days is tested, then weekly dates plus every income date, because affordability
 * changes when money arrives.
 */
export function earliestAffordableDate(data: FinanceData, input: PurchaseInput, target: TargetLevel, opts: EvaluateOptions & { searchMonths?: number }): EarliestDateResult {
  const cache = opts.cache ?? createCache();
  const months = opts.searchMonths ?? 12;
  const until = addMonths(opts.today, months);
  const probe = buildPurchasePlan({ ...input, date: opts.today });
  if (probe.missing.length) return { status: 'insufficient_data', date: null, checkedUntil: until, message: `Add ${probe.missing.join(', ')} first.` };
  const rules = opts.rules ?? data.prefs.affordability ?? DEFAULT_AFFORDABILITY;
  // A shared horizon long enough for the latest candidate.
  const latest = buildPurchasePlan({ ...input, date: until, firstPaymentDate: input.firstPaymentDate ? addDays(until, diffDays(input.firstPaymentDate, input.date)) : null });
  const end = minDate(maxDate(addMonths(until, rules.minHorizonMonths), addMonths(latest.lastPaymentDate, 1)), addMonths(opts.today, 48));
  const mode = opts.mode ?? data.prefs.forecastMode;
  const base = baseRun(data, opts.today, end, mode, cache);
  const candidates = new Set<ISODate>();
  for (let i = 0; i <= 90; i++) candidates.add(addDays(opts.today, i));
  for (let d = addDays(opts.today, 91); d <= until; d = addDays(d, 7)) candidates.add(d);
  for (const e of base.events) if (e.liquidDelta > 0 && e.date <= until) {
    candidates.add(e.date);
    candidates.add(addDays(e.date, 1));
  }
  const sorted = [...candidates].filter((d) => d >= opts.today && d <= until).sort();
  for (const d of sorted) {
    const shift = input.firstPaymentDate ? diffDays(input.firstPaymentDate, input.date) : null;
    const candidate: PurchaseInput = { ...input, date: d, firstPaymentDate: shift != null ? addDays(d, shift) : null };
    const v = evaluatePurchase(data, candidate, { ...opts, rules, cache, horizonEnd: end }).verdict;
    if (meets(v, target)) {
      return { status: d === opts.today ? 'today' : 'ok', date: d, verdict: v, checkedUntil: until, message: '' };
    }
  }
  return { status: 'none', date: null, checkedUntil: until, message: `No date before ${formatDate(until, data.prefs.dateFormat)} meets this level under the current forecast.` };
}

// ─── Strategies ─────────────────────────────────────────────────────────────

export interface StrategyRow {
  key: string;
  label: string;
  detail: string;
  input: PurchaseInput;
  verdict: Verdict;
  totalCost: Minor | null;
  financingCost: Minor | null;
  periodic: Minor | null;
  periodicLabel: string | null;
  lowestAvailable: Minor;
  lastPayment: ISODate;
  recommended?: boolean;
  isCurrent?: boolean;
}

export function compareStrategies(data: FinanceData, input: PurchaseInput, opts: EvaluateOptions & { customDate?: ISODate | null }): StrategyRow[] {
  const cache = opts.cache ?? createCache();
  const price = input.price ?? 0;
  const variants: { key: string; label: string; detail: string; input: PurchaseInput }[] = [];
  const shiftDate = (inp: PurchaseInput, d: ISODate): PurchaseInput => ({
    ...inp,
    date: d,
    firstPaymentDate: inp.firstPaymentDate ? addDays(d, diffDays(inp.firstPaymentDate, inp.date)) : null,
  });
  variants.push({ key: 'current', label: 'Your plan', detail: METHOD_LABELS[input.method], input });
  if (input.date !== opts.today) variants.push({ key: 'today', label: 'Buy today', detail: formatDate(opts.today, data.prefs.dateFormat, { year: false }), input: shiftDate(input, opts.today) });
  const nextMonth = addMonths(input.date || opts.today, 1);
  variants.push({ key: 'next_month', label: 'Wait one month', detail: formatDate(nextMonth, data.prefs.dateFormat, { year: false }), input: shiftDate(input, nextMonth) });
  variants.push({ key: 'three_months', label: 'Wait three months', detail: formatDate(addMonths(input.date || opts.today, 3), data.prefs.dateFormat, { year: false }), input: shiftDate(input, addMonths(input.date || opts.today, 3)) });
  if (opts.customDate && opts.customDate !== input.date) variants.push({ key: 'custom_date', label: 'On your chosen date', detail: formatDate(opts.customDate, data.prefs.dateFormat, { year: false }), input: shiftDate(input, opts.customDate) });
  if (input.method !== 'upfront') variants.push({ key: 'upfront', label: 'Pay in full', detail: 'No financing', input: { ...input, method: 'upfront', upfront: null, installmentCount: null, scheduleOverrides: null } });
  const isFinanced = input.method === 'financed' || input.method === 'partial';
  const apr = isFinanced ? input.apr : null;
  for (const n of [3, 6, 12]) {
    if ((input.method === 'installments' || isFinanced) && input.installmentCount === n) continue;
    if (input.method === 'upfront' || input.method === 'installments') {
      variants.push({ key: `inst_${n}`, label: `${n} interest-free installments`, detail: 'If offered at 0% APR', input: { ...input, method: 'installments', installmentCount: n, installmentFrequency: 'monthly', upfront: null, apr: null, firstPaymentDate: null, scheduleOverrides: null } });
    } else if (apr != null) {
      variants.push({ key: `fin_${n}`, label: `${n} payments at ${apr}% APR`, detail: 'Same rate, different term', input: { ...input, installmentCount: n, scheduleOverrides: null } });
    }
  }
  if (isFinanced && apr != null && (input.installmentCount ?? 0) > 0) {
    const longer = Math.round((input.installmentCount ?? 12) * 1.5);
    variants.push({ key: 'longer', label: `Extend to ${longer} payments`, detail: 'Lower payment, more interest', input: { ...input, installmentCount: longer, scheduleOverrides: null } });
  }
  if (input.method !== 'upfront' && input.method !== 'recurring') {
    const down = Math.round(price * 0.25);
    if ((input.upfront ?? 0) < down) variants.push({ key: 'more_down', label: 'Put 25% down', detail: formatMoney(down, { currency: data.prefs.currency, cents: false }), input: { ...input, method: input.method === 'installments' ? 'installments' : input.method === 'financed' ? 'partial' : input.method, upfront: down, scheduleOverrides: null } });
  }
  variants.push({ key: 'smaller', label: 'Spend 20% less', detail: formatMoney(roundMinor(price * 0.8), { currency: data.prefs.currency, cents: false }), input: { ...input, price: roundMinor(price * 0.8), upfront: input.upfront ? roundMinor(input.upfront * 0.8) : input.upfront, scheduleOverrides: null } });

  const rows: StrategyRow[] = variants.map((v) => {
    const r = evaluatePurchase(data, v.input, { ...opts, cache, fast: false });
    const totalCost = r.plan.financingCost != null ? r.plan.price + r.plan.financingCost : null;
    return {
      key: v.key,
      label: v.label,
      detail: v.detail,
      input: v.input,
      verdict: r.verdict,
      totalCost,
      financingCost: r.plan.financingCost,
      periodic: r.plan.periodicPayment,
      periodicLabel: r.plan.periodicLabel,
      lowestAvailable: r.purchaseFacts.availableMin,
      lastPayment: r.plan.lastPaymentDate,
      isCurrent: v.key === 'current',
    };
  });
  // Recommendation: best verdict, then lowest total cost, then earliest completion, then the
  // largest remaining buffer. A lower monthly payment alone never wins.
  const candidates = rows.filter((r) => r.key !== 'smaller' && r.verdict !== 'insufficient_data');
  candidates.sort(
    (a, b) =>
      verdictRank(a.verdict) - verdictRank(b.verdict) ||
      (a.totalCost ?? Infinity) - (b.totalCost ?? Infinity) ||
      (a.input.date < b.input.date ? -1 : a.input.date > b.input.date ? 1 : 0) ||
      b.lowestAvailable - a.lowestAvailable,
  );
  if (candidates[0]) candidates[0].recommended = true;
  return rows;
}

export function defaultPurchaseInput(today: ISODate, accountId?: string | null): PurchaseInput {
  return {
    name: '',
    categoryId: 'shopping',
    price: null,
    date: today,
    method: 'upfront',
    accountId: accountId ?? null,
    upfront: null,
    installmentCount: 6,
    installmentFrequency: 'monthly',
    apr: null,
    financingCostOverride: null,
    fees: null,
    firstPaymentDate: null,
    extraCosts: null,
    recurringCost: null,
    recurringMonths: null,
    customSchedule: null,
    scheduleOverrides: null,
    notes: '',
  };
}

export function liquidAccounts(data: FinanceData) {
  const balances = accountBalances(data);
  return data.accounts.filter(isLiquidAccount).map((a) => ({ account: a, balance: balances[a.id] ?? 0 }));
}
