type Row = { label: string; value: number; emphasis: boolean };

/** Two or more horizontal bars on a shared scale (value / max). */
export default function ComparisonBar({
  rows,
  max,
  unit = "",
  label,
}: {
  rows: Row[];
  max: number;
  unit?: string;
  label: string;
}) {
  return (
    <div className="bar-anim space-y-2.5" role="img" aria-label={label}>
      {rows.map((r) => (
        <div key={r.label} aria-hidden="true">
          <div className="t-label mb-1 flex justify-between">
            <span className="text-fg-3">{r.label}</span>
            <span className="text-fg-2">
              {r.value}
              {unit}
            </span>
          </div>
          <span className="relative block h-[6px] overflow-hidden rounded-[2px]">
            <span
              className="bar-fill absolute inset-y-0 left-0 block w-full rounded-[2px]"
              style={{
                ["--v" as string]: r.value / max,
                background: r.emphasis ? "var(--chart-fill)" : "var(--chart-muted)",
              }}
            />
          </span>
        </div>
      ))}
    </div>
  );
}
