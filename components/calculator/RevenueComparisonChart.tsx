import { display } from "@/lib/calculator";

/** Annual opportunity: recovery bar drawn proportionally to the theoretical maximum. */
export default function RevenueComparisonChart({ max, recovery }: { max: number; recovery: number }) {
  const ratio = max > 0 ? Math.min(1, recovery / max) : 0;
  const rows = [
    { label: "Theoretical maximum", value: max, width: max > 0 ? 1 : 0, color: "var(--chart-secondary)" },
    { label: "Your recovery scenario", value: recovery, width: ratio, color: "var(--brand-accent)" },
  ];
  return (
    <div>
      <p className="eyebrow uppercase">Annual revenue opportunity</p>
      <div className="mt-4 space-y-4">
        {rows.map((r) => (
          <div key={r.label}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <span className="t-caption text-fg-2">{r.label}</span>
              <span className="t-label text-[12px] text-fg">{display.currency(r.value)}</span>
            </div>
            <div className="h-[6px] w-full overflow-hidden rounded-[2px] bg-[#1a1a1a]" aria-hidden="true">
              <div
                className="calc-bar h-full rounded-[2px]"
                style={{ width: `${r.width * 100}%`, background: r.color }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
