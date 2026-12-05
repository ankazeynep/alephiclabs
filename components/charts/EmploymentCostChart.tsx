import {
  agencyAnnualMax,
  agencyAnnualMin,
  agencyMonthlyMax,
  inHouseTotal,
  maxAnnualSavings,
  pricing,
  usd,
} from "@/lib/pricing";

/** In-house cost against the range of an end-to-end engagement, on one shared scale. */
export default function EmploymentCostChart() {
  const pct = (n: number) => `${(n / inHouseTotal) * 100}%`;
  return (
    <div className="panel-diagram p-5 sm:p-8">
      <div
        className="bar-anim space-y-6"
        role="img"
        aria-label={`Annual cost: hire in-house ${usd(inHouseTotal)}; work with us between ${usd(agencyAnnualMin)} and ${usd(agencyAnnualMax)}.`}
      >
        <div aria-hidden="true">
          <div className="mb-2 flex items-baseline justify-between gap-4">
            <span className="text-[14px] font-medium text-fg">Hire in-house</span>
            <span className="t-label text-[13px] text-fg">{usd(inHouseTotal)}</span>
          </div>
          <div className="relative h-[10px] w-full overflow-hidden rounded-[3px] bg-[#161616]">
            <div
              className="bar-fill absolute inset-y-0 left-0 w-full rounded-[3px]"
              style={{ background: "var(--chart-secondary)" }}
            />
          </div>
        </div>
        <div aria-hidden="true">
          <div className="mb-2 flex items-baseline justify-between gap-4">
            <span className="text-[14px] font-medium text-fg">Work with us</span>
            <span className="t-label text-[13px] text-fg">
              {usd(agencyAnnualMin)}-{usd(agencyAnnualMax)}
            </span>
          </div>
          <div className="relative h-[10px] w-full overflow-hidden rounded-[3px] bg-[#161616]">
            {/* the full range, lighter, and the starting fee, solid */}
            <div
              className="bar-fill absolute inset-y-0 left-0 rounded-[3px]"
              style={{ width: pct(agencyAnnualMax), background: "rgba(217, 217, 217, 0.28)" }}
            />
            <div
              className="bar-fill absolute inset-y-0 left-0 rounded-[3px]"
              style={{ width: pct(agencyAnnualMin), background: "var(--chart-fill)" }}
            />
          </div>
          <div className="t-label relative mt-1.5 h-4 text-fg-3">
            <span className="absolute -translate-x-full" style={{ left: pct(agencyAnnualMin) }}>
              {usd(agencyAnnualMin)}
            </span>
            <span className="absolute -translate-x-full" style={{ left: pct(agencyAnnualMax) }}>
              {usd(agencyAnnualMax)}
            </span>
          </div>
        </div>
      </div>
      <div className="mt-8 border-t border-line pt-6">
        <p className="t-h3 text-fg">Keep up to {usd(maxAnnualSavings)} per year in your pocket.</p>
        <p className="t-caption mt-1.5 text-fg-muted">
          Illustrative comparison against a {usd(pricing.mid.amount)}-{usd(agencyMonthlyMax)}/month agency engagement.
        </p>
      </div>
    </div>
  );
}
