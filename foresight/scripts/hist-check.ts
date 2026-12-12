import { buildDemoData, periodActuals, recentPeriods, formatMoney } from '../src/domain';
const today = process.argv[2] ?? '2026-12-12';
const d = buildDemoData(today);
const f = (m: number) => formatMoney(m, { cents: false });
for (const p of recentPeriods(today, 6, 1)) {
  const a = periodActuals(d, p);
  console.log(p, 'inc', f(a.income), 'spend', f(a.spending), 'debt', f(a.debtPayments), 'sav', f(a.savings), 'inv', f(a.investments), 'net', f(a.net), Object.entries(a.byCategory).map(([k, v]) => `${k}:${Math.round(v / 100)}`).join(' '));
}
