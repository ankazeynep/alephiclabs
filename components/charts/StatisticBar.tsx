/** A 100% bar with the filled share shown in light grey. Animates once in view. */
export default function StatisticBar({ value, label }: { value: number; label: string }) {
  const v = Math.max(0, Math.min(100, value)) / 100;
  return (
    <div className="bar-anim" role="img" aria-label={label}>
      <div className="t-label mb-1 flex justify-between text-fg-3" aria-hidden="true">
        <span className="text-fg-2">{value}%</span>
        <span>100%</span>
      </div>
      <div className="relative h-[6px] w-full overflow-hidden rounded-[2px] bg-[var(--chart-track)]">
        <div
          className="bar-fill absolute inset-y-0 left-0 w-full bg-[var(--chart-fill)]"
          style={{ ["--v" as string]: v }}
        />
      </div>
    </div>
  );
}
