# Progress checklist

Status key: ✅ done · ◐ partial (see note) · ⬜ not done

## Phase 1: Foundation

- ✅ Expo SDK 58 + React Native + TypeScript project, Expo Router, iOS and Android config
- ✅ Domain model and types for accounts, transactions, income, obligations, debts, goals,
  budgets, assets, simulations, scenarios and snapshots
- ✅ Integer minor-unit money, ISO dates, recurrence engine
- ✅ Brand config isolated in `src/config/brand.ts`

## Phase 2: Forecasting engine

- ✅ Daily event engine with liquid, protected and net-worth deltas
- ✅ Daily low point (payments before same-day income), funding gaps, reserve breaches,
  dips into savings
- ✅ Confirmed / expected / uncertain income; Conservative, Base and Optimistic modes
- ✅ Monthly roll-up, everyday spending estimate spread weekly
- ✅ Reconciliation: completed transactions remove their scheduled occurrence
- ✅ Overdue bills and missed expected income are surfaced, not silently dropped
- ✅ Debt amortisation, payoff projection, extra-payment comparison; no invented interest

## Phase 3: Purchase affordability simulator

- ✅ Pay in full, interest-free installments, financing with APR or total cost, custom
  schedule, editable installment amounts
- ✅ Down payment, fees, extra one-off costs, recurring ownership costs
- ✅ Six verdicts with plain-language reasons and a confidence level
- ✅ Baseline issues separated from issues the purchase creates
- ✅ With / without chart, cost breakdown, goals at risk
- ✅ Payment strategies with a recommendation, ranked by safety, then total cost, then
  earliest finish
- ✅ Maximum affordable amount (exact to $1) and earliest affordable date, per target
  verdict
- ✅ Save, compare, commit to plan (creates scheduled transactions), uncommit

## Phase 4: Storage and state

- ✅ Versioned SQLite schema with a migration runner and row-level diff persistence
- ✅ Transactions and rollback on failure
- ✅ Separate demo and personal workspaces
- ✅ Web-preview storage fallback (`localStorage`), labelled as such

## Phase 5: Design system and navigation

- ✅ "Obsidian Glass" tokens, Inter with tabular numerals, glass cards, gradients, haptics
- ✅ Custom five-tab bar with a raised Simulator tab
- ✅ Sheets, form fields (money, number, date, select, schedule), badges, charts
- ✅ Hide-balances privacy toggle

## Phase 6: Onboarding

- ✅ Intro slides, then a choice between demo data and your own finances
- ✅ Six-step guided setup: region, accounts, income, bills (with presets),
  spending and reserve, summary
- ✅ Tracking start date, so bills dated before setup are not flagged as overdue

## Phase 7: Core screens

- ✅ Home dashboard
- ✅ Activity (search, filters, grouping), transaction add/edit/detail, quick add
- ✅ Accounts list/detail/edit, archive vs delete, balance update with adjustment record
- ✅ Income list/edit with future changes
- ✅ Recurring bills and subscriptions with kind filter and totals
- ✅ Debts list/detail/edit with schedule and mark-paid
- ✅ Forecast tab, cash-flow calendar, month detail

## Phase 8: Planning

- ✅ Budgets by month and category with pace markers and projected spend
- ✅ Goals with allocation adjustments and projected completion
- ✅ Emergency fund (one per workspace) with months-of-essentials coverage
- ✅ Assets with valuation history, net worth over time
- ✅ Scenario Lab: templates, multi-change scenarios, results, compare, include saved
  simulations

## Phase 9: Insight

- ✅ Financial health in eight areas, each with "How this is decided"
- ✅ Alerts with severity, "Why am I seeing this?" and dismiss, including a reminder when a cash account has had no activity for 30 days
- ✅ Reports: cash flow, spending by category, savings rate
- ✅ Actual vs forecast from automatic monthly snapshots (plus manual snapshots)

## Phase 10: Settings, data and quality

- ✅ Settings: workspace switch, demo reset, reserve and spending, forecast defaults,
  affordability rules, region (currency change warns there is no conversion), display
- ✅ JSON backup export/import with validation and confirmation; CSV transactions and
  forecast export; delete personal data
- ✅ 71 unit tests, including the four required scenarios
- ✅ Typecheck and lint clean; web export and iOS/Android JS bundles build
- ✅ Web-preview smoke test with Playwright at phone sizes (demo and personal paths)
- ✅ README, this checklist, product notes, limitations and readiness

## Not done / out of scope

- ⬜ Run on a physical device, simulator or emulator
- ⬜ Native builds (Xcode, Gradle or EAS)
- ⬜ Screen-reader audit (VoiceOver / TalkBack)
- ⬜ Custom category management (fixed default category list today)
- ⬜ Local notifications for bills and alerts
- ⬜ App lock (biometric or passcode) and at-rest encryption
- ⬜ Cloud sync, bank connections, payments, accounts, subscriptions (excluded by the brief)
- ⬜ Light theme (the app is dark-only by design)
- ⬜ Localised translations (English only; currency and number and date formats are
  configurable)
