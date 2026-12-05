import Container from "@/components/layout/Container";
import Separator from "@/components/ui/Separator";
import SourceLink from "@/components/ui/SourceLink";
import StatisticBar from "@/components/charts/StatisticBar";
import ComparisonBar from "@/components/charts/ComparisonBar";
import { marketStats } from "@/lib/stats";

export default function MarketEvidence() {
  return (
    <section aria-labelledby="evidence-title" className="bg-bg">
      <Container>
        <Separator />
      </Container>
      <div className="section">
        <Container>
          <h2 id="evidence-title" className="t-h2 max-w-[640px]" data-reveal>
            In case you thought we were exaggerating.
          </h2>
          <ul className="stats-grid mt-12">
            {marketStats.map((s, i) => (
              <li key={s.source} className="flex flex-col" data-reveal style={{ ["--i" as string]: i }}>
                <div className="flex h-[64px] items-start">
                  <div className="w-full">
                    {s.chart.kind === "share" ? (
                      <StatisticBar value={s.chart.value} label={s.chartLabel} />
                    ) : (
                      <ComparisonBar rows={s.chart.rows} max={s.chart.max} unit={s.chart.unit} label={s.chartLabel} />
                    )}
                  </div>
                </div>
                <p className="t-stat mt-6 text-fg">{s.figure}</p>
                <p className="t-support mt-3 text-fg-2">{s.text}</p>
                <div className="mt-auto pt-5">
                  <SourceLink href={s.url} label={s.source} />
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </div>
    </section>
  );
}
