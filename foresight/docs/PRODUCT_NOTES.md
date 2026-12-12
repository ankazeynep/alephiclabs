# Product notes, assumptions and review

These are the decisions made while building Foresight, written down so they can be
challenged. Each one is a default chosen without user research.

## Core assumptions

**Available to spend is the main number.** Home leads with liquid cash minus money set aside
minus the reserve, not the bank balance. The bank balance overstates what you can spend
when part of it is earmarked.

**Daily low point, not end of day.** Payments due on a day are assumed to leave before income
arriving that day. This is deliberately pessimistic. Banks differ, and a payday bill is
exactly where people get caught.

**Everyday spending is an estimate.** Unscheduled spending (groceries, fuel, eating out) is
two monthly figures, essentials and extras, deducted weekly. Recorded transactions do not
change the forecast estimate. Actual vs forecast shows how close the estimate was, and
unplanned categories are compared against these buckets.

**Income certainty matters.** Each income source is *confirmed*, *expected* or *uncertain*.
Conservative mode uses confirmed income only. A purchase that only works in a mode using
uncertain income is High Risk, even if Base says it is fine.

**A verdict only counts problems the purchase creates.** If your forecast already dips below
the reserve next March, a small purchase that does not make that dip deeper is not blamed for
it. Existing issues are shown separately. Without this, every purchase looks risky to people
whose plan already has a problem, and the verdict stops being useful.

**Comfortable vs Affordable.** Comfortable means the lowest available cash afterwards keeps
at least 65% of your baseline cushion, and at least 0.1 months of essential spending. Both
thresholds are editable in Settings → Affordability rules. They are judgement calls, not
industry standards.

**Strategies rank safety first.** The recommended payment strategy is the safest verdict,
then the lowest total cost, then the earliest finish. A lower monthly payment alone never
wins. Long financing can look easy month to month and still cost more.

**No invented interest.** Financing needs an APR or a total cost. If neither is given, the
result is Insufficient Data rather than a guess. Interest-free plans must be marked
interest-free explicitly. Unknown debt terms are shown as unknown, with no interest-saving
estimate.

**Credit cards are not free money.** A card purchase reduces available cash on the day it is
made, because the bill will come. Credit limits never count as cash or wealth.

**Currency is a label.** There is one currency per workspace. Changing it does not convert
amounts, and the confirmation says so. The app contains no exchange rates.

**Health has no single score.** Eight areas are each rated Strong, Stable, Needs attention or
At risk, and each shows how it was decided. A composite score would hide which area needs
work.

**Demo data is fictional and self-consistent.** Balances come from the transactions shown.
Dates move with today. Saved simulations show every verdict type. No real names, employers
or personal figures are used.

## Review: what works well

- One engine behind every screen, so numbers agree between Home, Forecast, the Simulator and
  Scenario Lab.
- The Simulator explains itself: reasons, the baseline comparison, the lowest point and
  when it happens, and how confident the answer is.
- Marking a bill paid reconciles it with the forecast, so recording reality never counts
  anything twice.
- Committing a simulation turns it into scheduled transactions that the forecast then
  includes. Re-evaluating the same simulation excludes its own commitments.

## Review: weaker spots and open questions

- **Everyday spending is coarse.** Two monthly figures are simple, but irregular spenders
  will see noisy actual-vs-forecast results. Per-category estimates or learning from history
  would help.
- **No notifications.** Alerts appear only when the app is opened. Bill reminders are the
  most obvious missing feature.
- **Manual balances drift.** Without bank connections, balances depend on the user
  recording transactions or updating balances. An in-app alert appears after 30 days without activity on a cash account, but
  there is no nudge outside the app.
- **Fixed categories.** The default list covers common cases, but users cannot add, rename
  or merge categories yet.
- **Single currency.** People with accounts in several currencies cannot model them.
- **Thresholds are untested with users.** The 65% comfort share, the 12-month minimum
  evaluation horizon and the reserve wording all need usability testing.
- **Web preview is not the product.** Layouts were checked in a phone-sized browser. Native
  details (keyboard avoidance, safe areas on specific devices, Android back behaviour,
  date-picker feel) still need device testing.
