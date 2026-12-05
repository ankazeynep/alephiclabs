import { display, type CalculatorResult, type ScenarioResult } from "@/lib/calculator";
import RevenueComparisonChart from "./RevenueComparisonChart";

const rows: { key: keyof ScenarioResult; label: string; format: (n: number) => string }[] = [
  { key: "appearances", label: "Recoverable appearances", format: display.count },
  { key: "inquiries", label: "Potential inquiries", format: display.decimal1 },
  { key: "customers", label: "Potential customers", format: display.decimal2 },
  { key: "monthlyRevenue", label: "Monthly revenue opportunity", format: display.currency },
];

function Scenario({ title, data, accent }: { title: string; data: ScenarioResult; accent?: boolean }) {
  return (
    <div className="min-w-0">
      <h3 className="flex items-center gap-2 text-[14px] font-semibold leading-[1.4] text-fg">
        {accent && <span className="accent-dot" aria-hidden="true" />}
        {title}
      </h3>
      <dl className="mt-3">
        {rows.map((r) => (
          <div key={r.key} className="flex items-baseline justify-between gap-3 border-b border-line-subtle py-2.5">
            <dt className="t-caption text-fg-muted">{r.label}</dt>
            <dd className="t-label text-[13px] text-fg">{r.format(data[r.key])}</dd>
          </div>
        ))}
        <div className="pt-4">
          <dt className="t-caption text-fg-2">Annual revenue opportunity</dt>
          <dd className="t-calc mt-1 text-fg">{display.currency(data.annualRevenue)}</dd>
        </div>
      </dl>
    </div>
  );
}

export default function CalculatorResults({ result }: { result: CalculatorResult }) {
  return (
    <div className="flex flex-col lg:sticky lg:top-[96px]">
      <div aria-live="polite" className="border-b border-line pb-6">
        <p className="t-caption text-fg-2">Estimated missed AI appearances</p>
        <p className="t-calc mt-1 text-fg">
          {display.count(result.missedAppearances)}
          <span className="ml-2 text-[14px] font-normal tracking-normal text-fg-muted">/ month</span>
        </p>
      </div>
      <div className="grid gap-8 py-6 sm:grid-cols-2 sm:gap-6">
        <Scenario title="Theoretical maximum" data={result.theoretical} />
        <Scenario title="Your recovery scenario" data={result.recovery} accent />
      </div>
      <div className="border-t border-line pt-6">
        <RevenueComparisonChart max={result.theoretical.annualRevenue} recovery={result.recovery.annualRevenue} />
      </div>
    </div>
  );
}
