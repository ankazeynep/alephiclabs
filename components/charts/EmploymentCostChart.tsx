import { agencyAnnual, annualDifference, inHouseTotal, pricing, usd } from "@/lib/pricing";

export default function EmploymentCostChart() {
  const rows = [
    { label: "Hire in-house", value: inHouseTotal, color: "var(--chart-secondary)" },
    { label: "Work with us", value: agencyAnnual, color: "var(--chart-fill)" },
  ];
  return (
    <div className="panel-diagram p-5 sm:p-8">
      <div
        className="bar-anim space-y-6"
        role="img"
        aria-label={`Annual cost: hire in-house ${usd(inHouseTotal)}; work with us ${usd(agencyAnnual)}.`}
      >
        {rows.map((r) => (
          <div key={r.label} aria-hidden="true">
            <div className="mb-2 flex items-baseline justify-between gap-4">
              <span className="text-[14px] font-medium text-fg">{r.label}</span>
              <span className="t-label text-[13px] text-fg">{usd(r.value)}</span>
            </div>
            <div className="relative h-[10px] w-full overflow-hidden rounded-[3px] bg-[#161616]">
              <div
                className="bar-fill absolute inset-y-0 left-0 rounded-[3px]"
                style={{
                  width: `${(r.value / inHouseTotal) * 100}%`,
                  background: r.color,
                }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-8 border-t border-line pt-6">
        <p className="t-calc text-fg">
          {usd(annualDifference)} <span className="font-sans text-[15px] font-medium tracking-normal">difference per year</span>
        </p>
        <p className="t-caption mt-1.5 text-fg-muted">
          Illustrative comparison against a {usd(pricing.mid.amount)}/month agency engagement.
        </p>
      </div>
    </div>
  );
}
