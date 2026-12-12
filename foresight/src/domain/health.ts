import { accountBalances, cashPosition, debtBalance, isLiquidAccount, overAllocations } from './balances';
import { addDays, addMonths, diffDays, formatDate, ISODate, monthLabel, periodOf } from './dates';
import { forecast, ForecastResult } from './forecast';
import { formatMoney, formatPercent, Minor } from './money';
import { budgetReport, emergencyFund, goalProgress, missingIncome, monthlyIncomeEstimate, monthlyObligations, upcomingItems } from './planning';
import { projectDebtFromToday } from './debts';
import { monthlyEquivalent } from './schedule';
import type { FinanceData } from './types';

export type HealthStatus = 'strong' | 'stable' | 'attention' | 'at_risk' | 'insufficient';

export const HEALTH_LABELS: Record<HealthStatus, string> = {
  strong: 'Strong',
  stable: 'Stable',
  attention: 'Needs attention',
  at_risk: 'At risk',
  insufficient: 'Insufficient data',
};

export interface HealthDimension {
  key: string;
  title: string;
  status: HealthStatus;
  headline: string;
  explanation: string;
  /** How the status was decided, shown on demand. */
  method: string;
  metric?: string;
}

export interface HealthReport {
  dimensions: HealthDimension[];
  summary: string;
  counts: Record<HealthStatus, number>;
}

export function financialHealth(data: FinanceData, today: ISODate, f6?: ForecastResult): HealthReport {
  const fc = f6 ?? forecast(data, { start: today, end: addMonths(today, 6), mode: 'base' });
  const fmt = (m: Minor) => formatMoney(m, { currency: data.prefs.currency, style: data.prefs.numberFormat, cents: false });
  const fd = (d: ISODate) => formatDate(d, data.prefs.dateFormat, { year: false });
  const dims: HealthDimension[] = [];
  const income = monthlyIncomeEstimate(data, 'expected');
  const ob = monthlyObligations(data);
  const pos = cashPosition(data);
  const hasData = data.accounts.length > 0;

  // 1. Cash-flow stability
  {
    const months = fc.months.filter((m) => m.end > m.start || fc.months.length === 1);
    const full = months.slice(months[0] && months[0].start !== months[0].period + '-01' ? 1 : 0);
    const negatives = full.filter((m) => m.net < 0).length;
    const avg = full.length ? full.reduce((s, m) => s + m.net, 0) / full.length : 0;
    let status: HealthStatus = 'insufficient';
    if (!data.incomes.length) status = 'insufficient';
    else if (negatives === 0 && avg > 0) status = 'strong';
    else if (avg > 0 && negatives <= 2) status = 'stable';
    else if (avg > 0) status = 'attention';
    else status = 'at_risk';
    dims.push({
      key: 'cashflow',
      title: 'Cash-flow stability',
      status,
      headline: status === 'insufficient' ? 'Add your income to assess cash flow' : `${avg >= 0 ? '+' : ''}${fmt(Math.round(avg))} average monthly net over 6 months`,
      explanation:
        status === 'insufficient'
          ? 'Cash flow can be assessed once income is recorded.'
          : negatives === 0
            ? 'Your projected cash flow is positive in every full month of the next six.'
            : `${negatives} of the next ${full.length} full months are projected to end with less cash than they start with.`,
      method: 'Strong: every full month in the 6-month base forecast has positive net cash flow. Stable: positive on average with at most two negative months. Needs attention: positive on average with more negative months. At risk: negative on average.',
    });
  }

  // 2. Liquidity (next 90 days)
  {
    const end90 = addDays(today, 90);
    const days = fc.days.filter((d) => d.date <= end90);
    const minLow = days.reduce((m, d) => Math.min(m, d.low), Infinity);
    const minDay = days.find((d) => d.low === minLow);
    let status: HealthStatus;
    if (!hasData) status = 'insufficient';
    else if (minLow < 0) status = 'at_risk';
    else if (minLow - (minDay?.protected ?? 0) < 0) status = 'attention';
    else if (minLow - (minDay?.protected ?? 0) - data.prefs.minReserve < 0) status = 'stable';
    else status = 'strong';
    dims.push({
      key: 'liquidity',
      title: 'Liquidity',
      status,
      headline: hasData ? `Lowest projected cash ${fmt(minLow === Infinity ? pos.liquid : minLow)}${minDay ? ` on ${fd(minDay.date)}` : ''}` : 'Add an account',
      explanation:
        status === 'at_risk'
          ? 'Your cash is projected to run out within 90 days. Look at the dates in your forecast to see which payments cause it.'
          : status === 'attention'
            ? 'Within 90 days your spending cash is projected to dip into money set aside for goals.'
            : status === 'stable'
              ? 'Cash stays positive, but briefly drops below your preferred reserve.'
              : 'Your cash stays above your reserve on every day of the next 90.',
      method: 'Uses the lowest daily balance in the next 90 days, assuming same-day payments leave before income arrives.',
    });
  }

  // 3. Reserve protection
  {
    const breach = fc.metrics.available;
    let status: HealthStatus;
    if (!hasData) status = 'insufficient';
    else if (data.prefs.minReserve <= 0) status = 'attention';
    else if (!breach.firstBreach) status = 'strong';
    else if (breach.breachDays <= 7) status = 'stable';
    else if (fc.metrics.unallocated.firstBreach) status = 'at_risk';
    else status = 'attention';
    dims.push({
      key: 'reserve',
      title: 'Reserve protection',
      status,
      headline: data.prefs.minReserve <= 0 ? 'No minimum reserve set' : breach.firstBreach ? `Below reserve on ${breach.breachDays} day${breach.breachDays === 1 ? '' : 's'}` : `Reserve of ${fmt(data.prefs.minReserve)} held for 6 months`,
      explanation:
        data.prefs.minReserve <= 0
          ? 'Setting a minimum cash reserve lets the forecast warn you before your spending cash gets too low.'
          : breach.firstBreach
            ? `Available cash first falls below your reserve on ${fd(breach.firstBreach)}.`
            : 'Your available cash never falls below your minimum reserve in the 6-month forecast.',
      method: 'Counts days in the 6-month base forecast where cash minus set-aside funds is below your minimum reserve.',
    });
  }

  // 4. Debt payment burden
  {
    const ratio = income > 0 ? ob.debt / income : null;
    let status: HealthStatus;
    if (ratio == null) status = data.debts.length ? 'insufficient' : hasData ? 'strong' : 'insufficient';
    else if (ratio < 0.1) status = 'strong';
    else if (ratio < 0.2) status = 'stable';
    else if (ratio < 0.36) status = 'attention';
    else status = 'at_risk';
    dims.push({
      key: 'debt',
      title: 'Debt payment burden',
      status,
      headline: ratio == null ? (data.debts.length ? 'Add income to compare' : 'No debts recorded') : `${formatPercent(ratio)} of monthly income goes to debt`,
      explanation: ratio == null ? 'Debt burden compares debt payments with income.' : `About ${fmt(ob.debt)} of debt payments per month against ${fmt(income)} of expected income.`,
      method: 'Monthly debt payments ÷ monthly expected income (net). Strong under 10%, stable under 20%, needs attention under 36%, otherwise at risk. These bands are planning guides, not lending criteria.',
      metric: ratio == null ? undefined : formatPercent(ratio),
    });
  }

  // 5. Savings progress
  {
    const goals = data.goals.filter((g) => !g.archived).map((g) => goalProgress(g, today));
    const dated = goals.filter((g) => g.status === 'on_track' || g.status === 'behind' || g.status === 'complete');
    const behind = goals.filter((g) => g.status === 'behind').length;
    let status: HealthStatus;
    if (!goals.length) status = 'insufficient';
    else if (!dated.length) status = 'stable';
    else if (behind === 0) status = 'strong';
    else if (behind < dated.length / 2) status = 'stable';
    else status = 'attention';
    dims.push({
      key: 'savings',
      title: 'Savings progress',
      status,
      headline: goals.length ? `${goals.length - behind} of ${goals.length} goals on track` : 'No savings goals yet',
      explanation: behind ? `${behind} goal${behind > 1 ? 's are' : ' is'} projected to miss ${behind > 1 ? 'their' : 'its'} target date at the current contribution rate.` : goals.length ? 'Your planned contributions reach every dated goal on time.' : 'Goals help you set money aside for planned expenses.',
      method: 'Compares each goal’s projected completion date (from its planned contributions) with its target date.',
    });
  }

  // 6. Income concentration
  {
    const active = data.incomes.filter((i) => i.active && i.schedule.frequency !== 'once');
    const amounts = active.map((i) => monthlyEquivalent(i.amount, i.schedule));
    const total = amounts.reduce((s, v) => s + v, 0);
    const top = total > 0 ? Math.max(...amounts) / total : null;
    let status: HealthStatus;
    if (top == null) status = 'insufficient';
    else if (top <= 0.6) status = 'strong';
    else if (top <= 0.85) status = 'stable';
    else status = 'attention';
    dims.push({
      key: 'concentration',
      title: 'Income concentration',
      status,
      headline: top == null ? 'No regular income recorded' : `${formatPercent(top)} of income from one source`,
      explanation: top == null ? 'Add income sources to assess concentration.' : top > 0.85 ? 'Most of your income depends on one source. That is common; it makes your emergency fund more important.' : 'Your income comes from more than one meaningful source.',
      method: 'Share of regular monthly income from the largest source. Over 85% needs attention, 60–85% is stable, under 60% is strong.',
    });
  }

  // 7. Resilience (emergency coverage vs the user's own target)
  {
    const ef = emergencyFund(data);
    let status: HealthStatus;
    if (ef.coverageMonths == null || ef.target <= 0) status = 'insufficient';
    else {
      const share = ef.current / ef.target;
      status = share >= 1 ? 'strong' : share >= 0.6 ? 'stable' : share >= 0.25 ? 'attention' : 'at_risk';
    }
    dims.push({
      key: 'resilience',
      title: 'Financial resilience',
      status,
      headline: ef.coverageMonths == null ? 'Add essential costs to assess' : `Emergency savings cover ~${ef.coverageMonths} months of essentials`,
      explanation:
        ef.coverageMonths == null
          ? 'Resilience compares emergency savings with essential monthly costs.'
          : `${fmt(ef.current)} set aside against your target of ${fmt(ef.target)}${ef.targetMonths ? ` (${ef.targetMonths} months)` : ''}.`,
      method: 'Emergency savings ÷ your own emergency-fund target. Strong at 100%, stable from 60%, needs attention from 25%.',
    });
  }

  // 8. Upcoming commitments (next 30 days)
  {
    const items = upcomingItems(data, today, 30).filter((i) => i.kind !== 'savings');
    const due = items.reduce((s, i) => s + i.amount, 0);
    const inc30 = fc.events.filter((e) => e.group === 'income' && e.date <= addDays(today, 30)).reduce((s, e) => s + e.liquidDelta, 0);
    const cover = pos.unallocated + inc30;
    let status: HealthStatus;
    if (!hasData) status = 'insufficient';
    else if (due <= 0) status = 'strong';
    else if (cover >= due * 1.5) status = 'strong';
    else if (cover >= due) status = 'stable';
    else if (pos.liquid + inc30 >= due) status = 'attention';
    else status = 'at_risk';
    dims.push({
      key: 'commitments',
      title: 'Upcoming commitments',
      status,
      headline: `${fmt(due)} due in the next 30 days`,
      explanation: `Unallocated cash plus income expected in the next 30 days is ${fmt(cover)}.`,
      method: 'Compares scheduled bills and debt payments in the next 30 days with unallocated cash plus expected income in the same period.',
    });
  }

  const counts = { strong: 0, stable: 0, attention: 0, at_risk: 0, insufficient: 0 } as Record<HealthStatus, number>;
  for (const d of dims) counts[d.status]++;
  const assessed = dims.length - counts.insufficient;
  const good = counts.strong + counts.stable;
  const summary = assessed === 0 ? 'Add accounts, income and bills to see your financial health.' : `${good} of ${assessed} assessed areas are strong or stable${counts.at_risk ? `; ${counts.at_risk} need${counts.at_risk === 1 ? 's' : ''} prompt attention` : counts.attention ? `; ${counts.attention} could use attention` : ''}.`;
  return { dimensions: dims, summary, counts };
}

// ─── Alerts and insights ────────────────────────────────────────────────────

export type AlertSeverity = 'info' | 'positive' | 'attention' | 'warning' | 'critical';

export const SEVERITY_ORDER: AlertSeverity[] = ['critical', 'warning', 'attention', 'positive', 'info'];

export interface Alert {
  key: string;
  severity: AlertSeverity;
  title: string;
  body: string;
  date?: ISODate;
  route?: string;
  dismissible: boolean;
  /** What data the alert is derived from (explainability). */
  basis: string;
  category: 'cash' | 'bills' | 'budget' | 'goals' | 'debt' | 'income' | 'data';
}

export function generateAlerts(data: FinanceData, today: ISODate, fc?: ForecastResult): Alert[] {
  const f = fc ?? forecast(data, { start: today, end: addMonths(today, 6), mode: data.prefs.forecastMode });
  const fmt = (m: Minor) => formatMoney(m, { currency: data.prefs.currency, style: data.prefs.numberFormat, cents: false });
  const fmtC = (m: Minor) => formatMoney(m, { currency: data.prefs.currency, style: data.prefs.numberFormat });
  const fd = (d: ISODate) => formatDate(d, data.prefs.dateFormat, { year: false });
  const alerts: Alert[] = [];
  const m = f.metrics;
  if (!data.accounts.length) return [{ key: 'setup:accounts', severity: 'info', title: 'Add your first account', body: 'Forecasts start from your account balances.', route: '/accounts', dismissible: false, basis: 'No accounts recorded.', category: 'data' }];

  // Cash
  if (m.liquid.firstBreach) {
    const month = f.months.find((x) => x.low < 0);
    alerts.push({
      key: `gap:${m.liquid.firstBreach}`,
      severity: 'critical',
      title: `Projected funding gap from ${fd(m.liquid.firstBreach)}`,
      body: `Your cash is projected to fall to ${fmt(m.liquid.min)} on ${fd(m.liquid.minDate)}${month && month.closing >= 0 ? ', even though the month ends positive' : ''}. Moving a payment date or adding income before then would close it.`,
      date: m.liquid.firstBreach,
      route: '/forecast',
      dismissible: false,
      basis: 'Lowest daily balance in your forecast, with payments assumed to leave before same-day income.',
      category: 'cash',
    });
  } else if (m.unallocated.firstBreach) {
    alerts.push({
      key: `protected:${m.unallocated.firstBreach}`,
      severity: 'warning',
      title: 'Spending cash dips into savings',
      body: `From ${fd(m.unallocated.firstBreach)} your spending cash is projected to need money set aside for goals (lowest ${fmt(m.unallocated.min)} unallocated).`,
      date: m.unallocated.firstBreach,
      route: '/forecast',
      dismissible: false,
      basis: 'Forecast cash minus goal allocations and earmarked accounts.',
      category: 'cash',
    });
  } else if (m.available.firstBreach) {
    const nextMonth = addMonths(today, 1).slice(0, 7);
    const when = m.available.firstBreach.slice(0, 7) === today.slice(0, 7) ? 'this month' : m.available.firstBreach.slice(0, 7) === nextMonth ? 'next month' : `on ${fd(m.available.firstBreach)}`;
    alerts.push({
      key: `reserve:${m.available.firstBreach}`,
      severity: 'attention',
      title: `Balance projected below your reserve ${when}`,
      body: `Available cash is projected to drop to ${fmt(m.available.min)} below your ${fmt(data.prefs.minReserve)} reserve around ${fd(m.available.minDate)}.`,
      date: m.available.firstBreach,
      route: '/forecast',
      dismissible: true,
      basis: 'Forecast cash minus set-aside funds and your minimum reserve.',
      category: 'cash',
    });
  } else if (data.incomes.length) {
    alerts.push({ key: 'cash:clear', severity: 'positive', title: 'Your reserve holds for the next six months', body: `The lowest projected available cash is ${fmt(m.available.min)} on ${fd(m.available.minDate)}.`, route: '/forecast', dismissible: true, basis: '6-month forecast.', category: 'cash' });
  }

  // Before next payday
  const items = upcomingItems(data, today, 45);
  const incomeEvents = f.events.filter((e) => e.group === 'income' && e.certainty !== 'uncertain');
  const nextPay = incomeEvents[0];
  if (nextPay) {
    const due = items.filter((i) => i.date <= nextPay.date && i.kind !== 'savings' && i.kind !== 'income').reduce((s, i) => s + i.amount, 0);
    const pos = cashPosition(data);
    if (due > Math.max(0, pos.unallocated)) {
      alerts.push({
        key: `payday:${nextPay.date}`,
        severity: 'warning',
        title: 'Bills before payday exceed spending cash',
        body: `${fmt(due)} is due before ${nextPay.label} on ${fd(nextPay.date)}, more than your ${fmt(Math.max(0, pos.unallocated))} of unallocated cash.`,
        date: nextPay.date,
        route: '/forecast/calendar',
        dismissible: true,
        basis: 'Scheduled payments due before the next expected income.',
        category: 'bills',
      });
    }
  }

  // Overdue and upcoming bills
  const overdue = items.filter((i) => i.status === 'overdue');
  if (overdue.length) {
    alerts.push({
      key: `overdue:${overdue.map((o) => o.key).join(',').slice(0, 80)}`,
      severity: 'warning',
      title: `${overdue.length} payment${overdue.length > 1 ? 's' : ''} not marked as paid`,
      body: `${overdue.slice(0, 3).map((o) => `${o.label} (${fd(o.occurrence)})`).join(', ')}. Mark them paid or skip them so they are not counted twice.`,
      route: '/',
      dismissible: false,
      basis: 'Scheduled occurrences in the last 30 days without a linked transaction. The forecast treats them as still due.',
      category: 'bills',
    });
  }
  const soon = items.filter((i) => i.status !== 'overdue' && i.date <= addDays(today, data.prefs.notifications.daysBefore) && (i.kind === 'bill' || i.kind === 'debt'));
  for (const i of soon.slice(0, 3)) {
    alerts.push({ key: `due:${i.key}`, severity: 'info', title: `${i.label} due ${i.date === today ? 'today' : fd(i.date)}`, body: `${fmtC(i.amount)}${i.estimate ? ' (estimated)' : ''}.`, date: i.date, route: '/', dismissible: true, basis: 'Recurring schedule.', category: 'bills' });
  }
  const renewals = items.filter((i) => i.kind === 'subscription' && i.date <= addDays(today, 7));
  if (renewals.length) alerts.push({ key: `renew:${renewals[0].key}`, severity: 'info', title: `${renewals.length} subscription renewal${renewals.length > 1 ? 's' : ''} this week`, body: renewals.map((r) => `${r.label} ${fmtC(r.amount)}`).join(' · '), route: '/recurring?kind=subscription', dismissible: true, basis: 'Subscription schedules.', category: 'bills' });

  // Large upcoming expense
  const monthlyIncome = monthlyIncomeEstimate(data, 'expected');
  const frequent = new Set(data.obligations.filter((o) => ['weekly', 'biweekly', 'twice_monthly', 'monthly'].includes(o.schedule.frequency)).map((o) => o.id));
  const large = f.events.find((e) => e.liquidDelta < 0 && e.kind !== 'everyday' && e.kind !== 'debt' && !(e.source.type === 'obligation' && frequent.has(e.source.id)) && e.amount >= Math.max(50000, monthlyIncome * 0.15) && e.date <= addDays(today, 75) && e.group !== 'savings');
  if (large) alerts.push({ key: `large:${large.id}`, severity: 'attention', title: `Large payment coming: ${large.label}`, body: `${fmt(large.amount)} on ${fd(large.date)}.`, date: large.date, route: '/forecast/calendar', dismissible: true, basis: 'Payments of at least 30% of monthly income in the next 60 days.', category: 'bills' });

  // Recurring burden
  const ob = monthlyObligations(data);
  if (monthlyIncome > 0) {
    const fixed = ob.bills + ob.subscriptions + ob.debt;
    const share = fixed / monthlyIncome;
    if (share >= 0.5)
      alerts.push({ key: 'burden', severity: 'attention', title: 'Fixed costs take a large share of income', body: `Recurring bills, subscriptions and debt payments are about ${formatPercent(share)} of your expected income (${fmt(fixed)} of ${fmt(monthlyIncome)} a month).`, route: '/recurring', dismissible: true, basis: 'Monthly equivalents of recurring obligations ÷ expected monthly income.', category: 'bills' });
  }

  // Debts ending
  const balances = accountBalances(data);
  for (const d of data.debts) {
    const proj = projectDebtFromToday(d, { accounts: data.accounts, balances, transactions: data.transactions, today });
    if (proj.payoffDate && proj.paidOff && proj.payoffDate <= addMonths(today, 4) && debtBalance(d, data.accounts, balances) > 0) {
      const months = Math.max(1, Math.round((new Date(proj.payoffDate).getTime() - new Date(today).getTime()) / (30.44 * 86400000)));
      alerts.push({ key: `debt_end:${d.id}`, severity: 'positive', title: d.linkedAccountId ? `${d.name} balance cleared in about ${months} month${months > 1 ? 's' : ''}` : `${d.name} ends in ${months} month${months > 1 ? 's' : ''}`, body: `The final payment is scheduled for ${fd(proj.payoffDate)}. That frees about ${fmt(monthlyEquivalent(d.paymentAmount, d.schedule))} a month.`, date: proj.payoffDate, route: `/debts/${d.id}`, dismissible: true, basis: 'Debt repayment schedule.', category: 'debt' });
    }
    if (proj.negativeAmortization) alerts.push({ key: `negam:${d.id}`, severity: 'warning', title: `${d.name}: payment below interest`, body: 'At this APR the scheduled payment does not cover the interest, so the balance will not go down.', route: `/debts/${d.id}`, dismissible: false, basis: 'Amortization using the APR you entered.', category: 'debt' });
  }

  // Budgets
  const period = periodOf(today, data.prefs.monthStartDay);
  const br = budgetReport(data, period, today);
  const budgetLines = [br.overall, ...br.categories].filter((l): l is NonNullable<typeof l> => !!l && l.status !== 'ok').slice(0, 3);
  for (const l of budgetLines) {
    if (l.status === 'over') alerts.push({ key: `budget_over:${period}:${l.key}`, severity: 'warning', title: `${l.label} budget exceeded`, body: `${fmt(l.spent)} spent of ${fmt(l.budget)}.`, route: '/budgets', dismissible: true, basis: 'Completed transactions this period vs. your budget.', category: 'budget' });
    else if (l.status === 'projected_over') alerts.push({ key: `budget_proj:${period}:${l.key}`, severity: 'attention', title: `${l.label} on pace to go over`, body: `Projected ${fmt(l.projected ?? 0)} against a ${fmt(l.budget)} budget.`, route: '/budgets', dismissible: true, basis: 'Spending so far, scheduled bills, and the current pace for the rest of the period.', category: 'budget' });
    else if (l.status === 'approaching') alerts.push({ key: `budget_near:${period}:${l.key}`, severity: 'info', title: `${l.label} budget ${formatPercent(l.ratio)} used`, body: `${fmt(l.remaining)} left this period.`, route: '/budgets', dismissible: true, basis: 'Completed transactions this period.', category: 'budget' });
  }

  // Goals
  for (const g of data.goals.filter((x) => !x.archived)) {
    const p = goalProgress(g, today);
    if (p.status === 'behind') alerts.push({ key: `goal_behind:${g.id}`, severity: 'attention', title: `${g.name} is behind schedule`, body: p.requiredMonthly ? `Reaching it by ${fd(g.targetDate!)} needs about ${fmt(p.requiredMonthly)} a month; you plan ${fmt(p.monthlyContribution)}.` : 'Contributions will not reach the target in time.', route: `/goals/${g.id}`, dismissible: true, basis: 'Planned contributions vs. target date.', category: 'goals' });
    if (p.status === 'complete') alerts.push({ key: `goal_done:${g.id}`, severity: 'positive', title: `${g.name} is fully funded`, body: `${fmt(g.target)} set aside.`, route: `/goals/${g.id}`, dismissible: true, basis: 'Goal allocation.', category: 'goals' });
  }
  const over = overAllocations(data.goals, data.accounts, balances);
  for (const o of over) {
    const acc = data.accounts.find((a) => a.id === o.accountId);
    alerts.push({ key: `overalloc:${o.accountId}`, severity: 'warning', title: 'Goals allocate more than the account holds', body: `Goals in ${acc?.name ?? 'an account'} claim ${fmt(o.allocated)}, but it holds ${fmt(o.balance)}. The same money cannot fund two goals.`, route: '/goals', dismissible: false, basis: 'Goal allocations vs. account balance.', category: 'goals' });
  }

  // Emergency fund
  const ef = emergencyFund(data);
  if (ef.coverageMonths != null && ef.essentialMonthly > 0) {
    alerts.push({ key: 'ef_coverage', severity: ef.current >= ef.target ? 'positive' : 'info', title: `Emergency savings cover about ${ef.coverageMonths} months of essentials`, body: ef.current >= ef.target ? 'You have reached your emergency-fund target.' : `${fmt(ef.remaining)} to go to reach your target of ${fmt(ef.target)}.`, route: '/emergency', dismissible: true, basis: 'Emergency fund ÷ essential bills, debt payments and essential everyday spending.', category: 'goals' });
  }

  // Missing income
  for (const mi of missingIncome(data, today).slice(-2)) {
    alerts.push({ key: `income_missing:${mi.incomeId}:${mi.date}`, severity: 'attention', title: `${mi.name} on ${fd(mi.date)} not recorded`, body: `${fmt(mi.amount)} was expected. Record it as received or skip it; until then the forecast does not count it.`, date: mi.date, route: '/income', dismissible: true, basis: 'Income schedule without a linked transaction.', category: 'income' });
  }
  // Income ending
  for (const inc of data.incomes) {
    if (inc.active && inc.schedule.end && inc.schedule.end >= today && inc.schedule.end <= addMonths(today, 3))
      alerts.push({ key: `income_end:${inc.id}`, severity: 'attention', title: `${inc.name} ends ${fd(inc.schedule.end)}`, body: 'Your forecast stops counting it after that date.', route: '/income', dismissible: true, basis: 'Income end date.', category: 'income' });
  }

  // Significant cash-flow change month to month
  if (f.months.length >= 3) {
    for (let i = 1; i < f.months.length - 1; i++) {
      const a = f.months[i - 1];
      const b = f.months[i];
      if (monthlyIncome > 0 && a.net - b.net > monthlyIncome * 0.4 && b.net < 0) {
        alerts.push({ key: `cf_drop:${b.period}`, severity: 'attention', title: `Cash flow drops sharply in ${monthLabel(b.period, true)}`, body: `Net cash flow falls from ${fmt(a.net)} to ${fmt(b.net)}. Check large or annual payments that month.`, route: `/forecast/month?period=${b.period}`, dismissible: true, basis: 'Monthly forecast.', category: 'cash' });
        break;
      }
    }
  }

  // Balances entered by hand drift unless something is recorded against them.
  const stale = staleAccounts(data, today);
  if (stale.length) {
    const names = stale.map((a) => a.name);
    const list = names.length > 2 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more` : names.join(' and ');
    alerts.push({
      key: `stale:${periodOf(today, data.prefs.monthStartDay)}`,
      severity: 'info',
      title: 'Check your balances',
      body: `Nothing has been recorded for ${list} in over ${STALE_DAYS} days. Updating the balance keeps the forecast accurate.`,
      route: '/accounts',
      dismissible: true,
      basis: `Cash accounts with no completed transaction or balance update in the last ${STALE_DAYS} days.`,
      category: 'data',
    });
  }

  const dismissed = new Set(data.dismissedAlerts.map((d) => d.id));
  return alerts
    .filter((a) => !(a.dismissible && dismissed.has(a.key)))
    .sort((a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity));
}

export const STALE_DAYS = 30;

/** Liquid accounts whose balance has not been confirmed by any activity for STALE_DAYS. */
export function staleAccounts(data: FinanceData, today: ISODate) {
  const last = new Map<string, ISODate>();
  const touch = (id: string | undefined | null, d: ISODate) => {
    if (id && (!last.has(id) || last.get(id)! < d)) last.set(id, d);
  };
  for (const t of data.transactions) {
    if (t.status !== 'completed' || t.date > today) continue;
    touch(t.accountId, t.date);
    touch(t.toAccountId, t.date);
  }
  return data.accounts.filter((a) => {
    if (!isLiquidAccount(a)) return false;
    const seen = [last.get(a.id), a.openingDate, a.openingSetAt?.slice(0, 10)].filter(Boolean).sort().pop()!;
    return diffDays(today, seen) > STALE_DAYS;
  });
}

