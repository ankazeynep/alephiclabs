import { buildDemoData, cashPosition, forecast, addMonths, evaluatePurchase, formatMoney, generateAlerts, financialHealth, netWorth, emergencyFund, createCache } from '../src/domain';
const today = process.argv[2] ?? '2026-12-12';
const d = buildDemoData(today);
const pos = cashPosition(d);
const f = (m: number) => formatMoney(m, { cents: false });
console.log('opening', d.accounts.map((a) => `${a.id}=${f(a.openingBalance)}`).join(' '));
console.log('pos', Object.fromEntries(Object.entries(pos).map(([k, v]) => [k, f(v)])));
const fc = forecast(d, { start: today, end: addMonths(today, 12), mode: 'base' });
for (const m of fc.months) console.log(m.period, 'in', f(m.income), 'out', f(m.expenses), 'debt', f(m.debt), 'sav', f(m.savings), 'one', f(m.oneTime), 'net', f(m.net), 'close', f(m.closing), 'low', f(m.low), 'lowAvail', f(m.lowAvailable), m.status);
console.log('metrics avail', f(fc.metrics.available.min), fc.metrics.available.minDate, fc.metrics.available.firstBreach, 'unalloc', f(fc.metrics.unallocated.min));
const cache = createCache();
for (const s of d.simulations) {
  const r = evaluatePurchase(d, s.input, { today, cache });
  console.log(s.name, r.verdict, '|', r.summary);
}
console.log('NW', f(netWorth(d).netWorth), 'EF', emergencyFund(d).coverageMonths, f(emergencyFund(d).essentialMonthly));
for (const a of generateAlerts(d, today)) console.log(' alert', a.severity, a.title);
console.log(financialHealth(d, today).dimensions.map((x) => `${x.key}:${x.status}`).join(' '));
