# Foresight

**Foresight** (working name) is a mobile-first personal finance app for iOS and Android. It
forecasts your cash day by day and answers one question before you spend: *can I afford
this, and what happens to the rest of my plan if I do?*

It is built with React Native, Expo and TypeScript. All data stays on the device. There
are no accounts, no bank connections, no cloud sync and no paywall.

> Foresight is a planning tool, not a licensed financial adviser. Every projection is an
> estimate based on the information you enter.

---

## Contents

- [What it does](#what-it-does)
- [Getting started](#getting-started)
- [Scripts](#scripts)
- [Architecture](#architecture)
- [Demo data vs your own data](#demo-data-vs-your-own-data)
- [Storage and privacy](#storage-and-privacy)
- [How the numbers work](#how-the-numbers-work)
- [Testing](#testing)
- [What has and has not been verified](#what-has-and-has-not-been-verified)
- [Further documents](#further-documents)

## What it does

There are five tabs. The Simulator tab is drawn as a raised accent button because it is the
flagship feature.

| Tab | Purpose |
| --- | --- |
| **Home** | Available-to-spend today (liquid cash minus money set aside and your reserve), a 30-day low-point chart, alerts, upcoming bills and income with one-tap "mark paid", this month's actuals, goals, net worth and health. |
| **Activity** | Every transaction, searchable and filterable by direction, account and status, grouped by date. |
| **Forecast** | Daily and monthly projections over 7 days to 24 months in three modes (Conservative, Base, Optimistic), key dates (lowest balance, funding gaps, reserve breaches), a cash-flow calendar and month detail. |
| **Simulator** | Purchase affordability: pay in full, interest-free installments, financing with interest, or a custom schedule. Gives one of six verdicts with reasons, a with/without chart, payment strategies, the maximum affordable amount, the earliest affordable date, and save/compare/commit. |
| **Plan** | Budgets, goals, emergency fund, debts, accounts, assets and net worth, Scenario Lab, financial health, reports, actual vs forecast, alerts and settings. |

Verdicts, in order of severity:

1. **Not Affordable**: the purchase creates or deepens a funding gap (cash below zero).
2. **High Risk**: cash stays positive only by dipping into money set aside for goals or the
   emergency fund, or the purchase only works if uncertain income arrives.
3. **Stretch**: available cash falls below your minimum reserve.
4. **Affordable**: no breach, but the cushion gets noticeably thinner.
5. **Comfortable**: no breach, and most of your cushion remains.
6. **Insufficient Data**: something essential is missing, such as financing terms or a cash
   account.

A verdict only counts problems the purchase *creates*. Problems that already exist in your
forecast are shown separately as "Already in your plan".

## Getting started

Requirements: Node.js 20 or later and npm. For a device, install **Expo Go** (or build a
development client). For simulators, install Xcode (macOS) or Android Studio.

```bash
cd foresight
```

```bash
npm install
```

```bash
npx expo start
```

Then press `i` for the iOS simulator, `a` for an Android emulator, or scan the QR code with
Expo Go. `npx expo start --web` opens a browser preview. The preview is useful for quick
checks, but the app is designed for phones.

On first launch you choose **Explore with demo data** or **Start with my own finances**.

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Start the Expo dev server |
| `npm run ios` / `npm run android` | Start and open on a simulator or emulator |
| `npm run web` | Browser preview |
| `npm test` | Run the unit tests (Vitest) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint with the Expo config (`expo lint`) |
| `npm run export:web` | Static web export of the preview |

## Architecture

```
src/
  app/          Expo Router screens (every file is a route)
    (tabs)/     Home, Activity, Forecast, Simulator, Plan
    onboarding/ Intro, demo-or-personal choice, six-step guided setup
    simulator/  new, result, strategies, compare
    scenarios/  Scenario Lab list, editor, compare
    ...         accounts, transactions, income, recurring, debts, budgets, goals, assets,
                forecast/calendar, forecast/month, health, reports, alerts, settings, ...
  domain/       Pure TypeScript engine: no React and no I/O, fully unit-tested
    money.ts      Integer minor units (cents), parsing, formatting, exact splitting
    dates.ts      ISO dates with UTC arithmetic, financial periods
    schedule.ts   Recurrence (weekly, biweekly, twice-monthly, monthly, custom, end dates)
    balances.ts   Balances, transfers, cash position, net worth
    forecast.ts   Daily event engine: liquid, protected and net-worth deltas per event
    purchase.ts   Purchase plans, affordability classification, max amount, earliest date
    scenario.ts   Scenario Lab changes and templates
    debts.ts      Amortisation, payoff projection, extra-payment comparison
    planning.ts   Budgets, goals, emergency fund, period actuals
    health.ts     Eight-area health assessment and explainable alerts
    reports.ts    Snapshots, actual vs forecast, net-worth history
    backup.ts     JSON backup validation, CSV export
    demo.ts       Fictional demo household, generated relative to today
  storage/      Versioned SQLite schema, migrations, repository (row-level diffs)
  state/        Zustand store, memoised selectors, record factories, labels
  ui/           Design-system components: Screen, Card, Sheet, fields, finance widgets
  charts/       SVG line, bar, donut, stacked-bar and sparkline charts
  theme/        "Obsidian Glass" tokens and Inter typography with tabular numerals
  config/       Brand name, tagline and disclaimers in one place (easy to rename)
```

Main design decisions:

- **One engine.** Home, Forecast, Simulator, Scenario Lab, health, alerts and reports all
  read from the same `forecast()` run, so every screen shows the same numbers.
- **Integer money.** Every amount is an integer number of minor units, so there is no
  floating-point drift. Installment splits always add up to the total exactly.
- **Liquid, protected and net worth are separate.** Each forecast event says how it changes
  spendable cash, money set aside, and net worth. A transfer to savings changes none of
  them except, for goal money, the protected amount. A card purchase reduces net worth when
  it is made, and paying the card moves cash without changing net worth.
- **Daily lows.** On any day, payments are assumed to leave before income arrives, so a
  bill due on payday shows the gap you may really see.
- **Reconciliation.** When you mark a scheduled bill or payday as paid, the transaction
  links to that occurrence, which is then removed from the forecast. Nothing is counted
  twice.
- **Memoisation.** Derived results are cached in a `WeakMap` keyed on the immutable data
  object, so they are recomputed only when the data changes.

To rename the product, edit `src/config/brand.ts` and the `name`, `slug`, `scheme` and
bundle identifiers in `app.json`. The bundle identifiers are placeholders
(`com.example.foresight`).

## Demo data vs your own data

There are two separate workspaces, stored under different keys in the same database:

- **Demo** is a fictional household with accounts, paychecks, bills, subscriptions, four
  debts, goals, an emergency fund, assets, six months of history, saved simulations and
  scenarios. All dates are generated relative to today, so the demo always looks current.
  *Reset demo data* in Settings regenerates it.
- **Personal** starts empty and is filled in through guided setup. Nothing from the demo
  ever enters it.

A "Demo data" badge is shown on every main screen while the demo is active. You can switch
workspaces in Settings without losing either one.

## Storage and privacy

| | |
| --- | --- |
| Where data lives | **iOS and Android:** a local SQLite database (`foresight.db`) in the app's sandbox. **Web preview:** browser `localStorage`. |
| Encryption | **None by the app.** The database is protected only by the operating system's app sandbox and device encryption. |
| Authentication or app lock | **Not implemented.** Anyone who can open the app on the device can see the data. |
| Cloud sync and backup | **Not implemented.** Use *Settings → Data → Export JSON* for a manual backup. |
| Network | The app makes no network requests for your data. There are no analytics, ads or bank connections. |
| Hide balances | A privacy toggle masks amounts on overview screens. It is a display setting, not security. |

The Settings screen states which storage is in use. Nothing in the app describes the data as
encrypted or synced.

## How the numbers work

- **Available to spend** = liquid cash − money allocated to goals and the emergency fund −
  minimum reserve.
- **Forecast modes.** *Conservative* includes confirmed income only (expected income is
  optional in Settings). *Base* includes confirmed and expected income. *Optimistic* also
  includes uncertain income.
- **Everyday spending** (groceries, fuel and so on) comes from two monthly estimates set in
  setup or Settings. It is spread weekly on a chosen weekday.
- **Financing.** Interest is only ever calculated from an APR you enter, or from a total
  cost you supply. If neither is known, the result is *Insufficient Data*. The app never
  assumes financing is interest-free. Interest-free plans must be marked as such
  explicitly.
- **Currency.** Changing the currency in Settings relabels amounts. It **does not convert**
  them, and the app says so before you confirm. There are no exchange rates in the app.
- **Health** is judged in eight separate areas with the reasoning shown. There is no single
  score.

The assumptions are listed in more detail in [`docs/PRODUCT_NOTES.md`](docs/PRODUCT_NOTES.md).

## Testing

```bash
npm test
```

There are 71 unit tests across the engine and storage layer. They include the four
required scenarios:

| Requirement | Test |
| --- | --- |
| $1,000 start, $1,200 bill before a $2,000 salary → $200 gap | `forecast.test.ts`: *finds a temporary $200 gap even though the final balance is positive* |
| $300 checking → savings transfer leaves net worth unchanged | `core.test.ts`: *a $300 transfer from checking to savings keeps net worth unchanged* |
| $100 in 3 installments sums to exactly $100 | `core.test.ts`: *installment rounding reconciles to the total*; `simulation.test.ts`: *three interest-free installments of a $100 item sum to exactly $100 on their dates* |
| $1,000 with a $300 reserve: $700 OK, $701 breaches | `simulation.test.ts`: *$700 upfront preserves the reserve; $701 breaches it* and *maximum affordable purchase is exactly $700* |

Other coverage: leap years and end-of-month scheduling, biweekly paydays, reconciliation
without double counting, card purchase/repayment accounting, debt amortisation to the cent,
refusal to invent interest, baseline-vs-purchase blame, scenario templates, demo data
consistency, SQLite migrations, diffs, rollback and workspace isolation, and backup
round-trips and validation.

## What has and has not been verified

Done in development:

- `npm run typecheck` passes.
- `npm run lint` passes with no errors or warnings.
- `npm test` passes: 71 tests.
- The web export builds. The web preview was driven with Playwright in Chromium at phone
  viewports (393×852 and 412×915), with no console errors:
  - the demo path through every tab and the main detail screens;
  - the personal path: guided setup, then a simulation on the entered data.
- JavaScript bundles were produced for iOS and Android with `expo export` (bundling only).

**Not** done:

- No run on a physical iPhone or Android device, or on an iOS simulator or Android
  emulator.
- No native build (Xcode, Gradle or EAS).
- No accessibility audit with VoiceOver or TalkBack. Components set accessibility labels,
  but they have not been tested with a screen reader.

See [`docs/LIMITATIONS.md`](docs/LIMITATIONS.md) before treating this as production-ready.

## Further documents

- [`docs/PROGRESS.md`](docs/PROGRESS.md): phase-by-phase checklist
- [`docs/PRODUCT_NOTES.md`](docs/PRODUCT_NOTES.md): product decisions, assumptions and review
- [`docs/LIMITATIONS.md`](docs/LIMITATIONS.md): known limitations and production-readiness
  checklist
