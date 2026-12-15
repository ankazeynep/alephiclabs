/**
 * Illustrative example: each platform's self-reported conversions, their sum,
 * and the sales a business actually recorded. Numbers are fictional and
 * labeled as such.
 */
const platforms = [
  { label: "Google Ads reports", value: 118, color: "#8A8A8A" },
  { label: "Meta Ads reports", value: 94, color: "#666666" },
  { label: "LinkedIn Ads reports", value: 38, color: "#4A4A4A" },
];
const combined = platforms.reduce((s, p) => s + p.value, 0);
const actual = 160;
const overCount = Math.round((combined / actual - 1) * 100);
const pct = (n: number) => `${(n / combined) * 100}%`;

function Row({ label, value, strong, children }: { label: string; value: number; strong?: boolean; children: React.ReactNode }) {
  return (
    <div aria-hidden="true">
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <span className={`text-[14px] ${strong ? "font-medium text-fg" : "text-fg-2"}`}>{label}</span>
        <span className={`t-label text-[13px] ${strong ? "text-fg" : "text-fg-2"}`}>{value}</span>
      </div>
      <div className="relative h-[10px] w-full overflow-hidden rounded-[3px] bg-[#161616]">{children}</div>
    </div>
  );
}

export default function AttributionGapChart() {
  let offset = 0;
  return (
    <div className="panel-diagram p-5 sm:p-8">
      <p className="d-label mb-6 text-fg-muted">Conversions in one month</p>
      <div
        className="bar-anim space-y-5"
        role="img"
        aria-label={`Illustrative example. Google Ads reports 118 conversions, Meta Ads 94 and LinkedIn Ads 38: ${combined} in total. The business recorded ${actual} sales, so the platforms together claim ${overCount}% more than happened.`}
      >
        {platforms.map((p) => (
          <Row key={p.label} label={p.label} value={p.value}>
            <div className="bar-fill absolute inset-y-0 left-0 rounded-[3px]" style={{ width: pct(p.value), background: p.color }} />
          </Row>
        ))}
        <div className="border-t border-line pt-5">
          <Row label="Platforms combined" value={combined} strong>
            {platforms.map((p) => {
              const left = offset;
              offset += p.value;
              return (
                <div
                  key={p.label}
                  className="bar-fill absolute inset-y-0"
                  style={{ left: pct(left), width: pct(p.value), background: p.color, transformOrigin: "left center" }}
                />
              );
            })}
          </Row>
        </div>
        <Row label="Sales you actually recorded" value={actual} strong>
          <div className="bar-fill absolute inset-y-0 left-0 rounded-[3px]" style={{ width: pct(actual), background: "var(--chart-fill)" }} />
        </Row>
      </div>
      <div className="mt-8 border-t border-line pt-6">
        <p className="t-h3 text-fg">{overCount}% more sales claimed than made.</p>
        <p className="t-caption mt-1.5 text-fg-muted">
          Illustrative example, not client data. Each platform takes credit for sales that other channels also touched.
        </p>
      </div>
    </div>
  );
}
