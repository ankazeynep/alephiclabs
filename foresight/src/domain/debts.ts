import { addDays, addMonths, ISODate } from './dates';
import { Minor, roundMinor } from './money';
import { occurrences, periodsPerYear } from './schedule';
import type { Account, Debt, Transaction } from './types';
import { debtBalance } from './balances';

export interface DebtPayment {
  date: ISODate;
  amount: Minor;
  /** Interest portion, or null when interest terms are unknown. */
  interest: Minor | null;
  principal: Minor | null;
  /** Balance after this payment, or null when it cannot be calculated. */
  balanceAfter: Minor | null;
  extra?: boolean;
  overdue?: boolean;
}

export interface DebtProjection {
  payments: DebtPayment[];
  /** Sum of all future scheduled payments (distinct from the outstanding principal). */
  remainingTotal: Minor;
  totalInterest: Minor | null;
  payoffDate: ISODate | null;
  /** True when the schedule ends because the balance is repaid, not because the cap was hit. */
  paidOff: boolean;
  /** The payment does not cover accruing interest; the balance would not fall. */
  negativeAmortization: boolean;
  interestKnown: boolean;
  notes: string[];
}

const MAX_PAYMENTS = 600;

export function interestIsKnown(d: Debt): boolean {
  return d.interestModel === 'interest_free' || (d.interestModel === 'amortizing' && d.apr != null && d.apr >= 0);
}

export interface ProjectOptions {
  from?: ISODate;
  /** Extra one-off payments (scenario testing). 'payoff' clears the remaining balance. */
  extraPayments?: { date: ISODate; amount: Minor | 'payoff' }[];
  /** Override the regular payment amount (e.g. "increase my payment"). */
  paymentOverride?: Minor;
  /** Occurrence dates already settled by a linked transaction. */
  settled?: Set<ISODate>;
  /** Occurrences before `from` that are unpaid. They are included as overdue. */
  overdueSince?: ISODate | null;
  /** Ignore the outstanding balance and use the schedule as stated (historical snapshots). */
  ignoreBalance?: boolean;
  until?: ISODate;
}

/**
 * Project a debt's future payments.
 *
 * - Manual schedules are used exactly as entered.
 * - Amortizing debts with a known APR accrue interest each period (APR / periods per year,
 *   rounded to the cent) and the final payment is reduced to clear the balance exactly.
 * - Interest-free debts reduce principal one for one.
 * - With unknown interest terms no interest is invented: if the remaining payment count is
 *   known the stated payments are projected; otherwise payments continue until the reported
 *   balance is covered, and the result is flagged as an estimate.
 */
export function projectDebt(debt: Debt, startBalance: Minor, opts: ProjectOptions = {}): DebtProjection {
  const from = opts.from ?? addDays(debt.balanceAsOf, 1);
  const until = opts.until ?? addMonths(from, 12 * 50);
  const notes: string[] = [];
  const settled = opts.settled ?? new Set<ISODate>();
  const skipped = new Set(debt.skipped ?? []);
  const interestKnown = interestIsKnown(debt);
  const payments: DebtPayment[] = [];
  const extras = (opts.extraPayments ?? []).slice().sort((a, b) => (a.date < b.date ? -1 : 1));

  if (debt.manualSchedule && debt.manualSchedule.length) {
    for (const p of [...debt.manualSchedule].sort((a, b) => (a.date < b.date ? -1 : 1))) {
      if (p.date < from && !(opts.overdueSince && p.date >= opts.overdueSince)) continue;
      if (p.date > until || settled.has(p.date) || skipped.has(p.date)) continue;
      payments.push({ date: p.date, amount: p.amount, interest: null, principal: null, balanceAfter: null, overdue: p.date < from });
    }
    const remainingTotal = payments.reduce((s, p) => s + p.amount, 0);
    return {
      payments,
      remainingTotal,
      totalInterest: null,
      payoffDate: payments.length ? payments[payments.length - 1].date : null,
      paidOff: true,
      negativeAmortization: false,
      interestKnown: false,
      notes: ['Uses the repayment schedule you entered.'],
    };
  }

  let balance = opts.ignoreBalance ? Number.MAX_SAFE_INTEGER : Math.max(0, startBalance);
  const payment = opts.paymentOverride ?? debt.paymentAmount;
  const rate = debt.interestModel === 'amortizing' && debt.apr != null ? debt.apr / 100 / periodsPerYear(debt.schedule) : 0;
  let totalInterest = 0;
  let negativeAmortization = false;
  let countLeft = debt.remainingPayments != null && debt.remainingPayments > 0 ? debt.remainingPayments : Infinity;
  const scheduleFrom = opts.overdueSince && opts.overdueSince < from ? opts.overdueSince : from;
  const dates = occurrences(debt.schedule, scheduleFrom, until).filter((d) => !settled.has(d) && !skipped.has(d) && (d >= from || (opts.overdueSince != null && d >= opts.overdueSince)));

  if (payment <= 0 && !extras.length) {
    notes.push('No payment amount is set, so no payments are projected.');
    return { payments, remainingTotal: 0, totalInterest: interestKnown ? 0 : null, payoffDate: null, paidOff: balance === 0, negativeAmortization: false, interestKnown, notes };
  }

  let extraIdx = 0;
  const applyExtrasBefore = (date: ISODate | null) => {
    while (extraIdx < extras.length && (date == null || extras[extraIdx].date <= date) && balance > 0) {
      const e = extras[extraIdx++];
      const amt = e.amount === 'payoff' ? balance : Math.min(balance, e.amount);
      if (amt <= 0) continue;
      balance -= amt;
      payments.push({ date: e.date, amount: amt, interest: interestKnown ? 0 : null, principal: amt, balanceAfter: balance, extra: true });
    }
  };

  for (const date of dates) {
    if (payments.length >= MAX_PAYMENTS) {
      notes.push('Projection capped at 600 payments.');
      break;
    }
    applyExtrasBefore(date);
    if (balance <= 0 || countLeft <= 0) break;
    if (debt.interestModel === 'unknown') {
      if (Number.isFinite(countLeft)) {
        payments.push({ date, amount: payment, interest: null, principal: null, balanceAfter: null, overdue: date < from });
      } else {
        const amt = Math.min(payment, balance);
        balance -= amt;
        payments.push({ date, amount: amt, interest: null, principal: null, balanceAfter: null, overdue: date < from });
      }
      countLeft -= 1;
      continue;
    }
    const interest = rate > 0 ? roundMinor(balance * rate) : 0;
    if (rate > 0 && payment <= interest) negativeAmortization = true;
    const due = Math.min(payment, balance + interest);
    const isLastByCount = countLeft === 1;
    const amount = isLastByCount && Number.isFinite(countLeft) ? balance + interest : due;
    const principalPart = amount - interest;
    balance = Math.max(0, balance + interest - amount);
    totalInterest += interest;
    payments.push({ date, amount, interest, principal: principalPart, balanceAfter: balance, overdue: date < from });
    countLeft -= 1;
    if (negativeAmortization && payments.length >= 24) {
      notes.push('The payment does not cover the interest charged, so the balance would not decrease.');
      break;
    }
  }
  applyExtrasBefore(null);

  if (debt.interestModel === 'unknown') {
    notes.push(
      Number.isFinite(debt.remainingPayments ?? Infinity)
        ? 'Interest terms are unknown: payments are projected from the stated payment count.'
        : 'Interest terms are unknown: payments are projected until the reported balance is covered. The real payoff may take longer.',
    );
  }
  const remainingTotal = payments.reduce((s, p) => s + p.amount, 0);
  const paidOff = opts.ignoreBalance ? false : debt.interestModel === 'unknown' && Number.isFinite(debt.remainingPayments ?? Infinity) ? true : balance <= 0;
  return {
    payments,
    remainingTotal,
    totalInterest: interestKnown ? totalInterest : null,
    payoffDate: paidOff && payments.length ? payments[payments.length - 1].date : null,
    paidOff,
    negativeAmortization,
    interestKnown,
    notes,
  };
}

export function settledOccurrences(transactions: Transaction[], kind: string, sourceId: string): Set<ISODate> {
  const s = new Set<ISODate>();
  for (const t of transactions) {
    if (t.link && t.link.kind === kind && t.link.sourceId === sourceId) s.add(t.link.occurrenceDate);
  }
  return s;
}

/** Full projection for a debt using today's balance (cards use the linked account balance). */
export function projectDebtFromToday(
  debt: Debt,
  ctx: { accounts: Account[]; balances: Record<string, Minor>; transactions: Transaction[]; today: ISODate; overdueSince?: ISODate | null },
  opts: Omit<ProjectOptions, 'from' | 'settled'> = {},
): DebtProjection {
  const balance = debtBalance(debt, ctx.accounts, ctx.balances);
  const settled = settledOccurrences(ctx.transactions, 'debt', debt.id);
  // Payments up to balanceAsOf are reflected in the principal; for linked cards today's balance is current.
  const from = debt.linkedAccountId ? ctx.today : addDays(debt.balanceAsOf, 1) > ctx.today ? addDays(debt.balanceAsOf, 1) : ctx.today;
  const overdueSince = debt.linkedAccountId ? ctx.overdueSince : maxOf(addDays(debt.balanceAsOf, 1), ctx.overdueSince ?? null);
  return projectDebt(debt, balance, { ...opts, from, settled, overdueSince: overdueSince && overdueSince < from ? overdueSince : null });
}

function maxOf(a: ISODate, b: ISODate | null): ISODate {
  return b && b > a ? b : a;
}

export interface ExtraPaymentComparison {
  base: DebtProjection;
  withExtra: DebtProjection;
  interestSaved: Minor | null;
  monthsSooner: number | null;
}

/** Compare payoff with and without extra payments; interest savings only when terms are known. */
export function compareExtraPayment(debt: Debt, balance: Minor, from: ISODate, extra: ProjectOptions): ExtraPaymentComparison {
  const base = projectDebt(debt, balance, { from });
  const withExtra = projectDebt(debt, balance, { from, ...extra });
  const interestSaved = base.totalInterest != null && withExtra.totalInterest != null && base.paidOff ? base.totalInterest - withExtra.totalInterest : null;
  let monthsSooner: number | null = null;
  if (base.payoffDate && withExtra.payoffDate) {
    const [y1, m1] = base.payoffDate.split('-').map(Number);
    const [y2, m2] = withExtra.payoffDate.split('-').map(Number);
    monthsSooner = (y1 - y2) * 12 + (m1 - m2);
  }
  return { base, withExtra, interestSaved, monthsSooner };
}
