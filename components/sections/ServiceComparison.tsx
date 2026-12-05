import Container from "@/components/layout/Container";
import { comparisonRows } from "@/lib/services";

const cols = [
  { key: "teaching", label: "Teaching" },
  { key: "strategy", label: "Strategy" },
  { key: "execution", label: "End-to-end" },
] as const;

export default function ServiceComparison() {
  return (
    <section aria-labelledby="compare-title" className="section bg-bg">
      <Container>
        <h2 id="compare-title" className="t-h2 max-w-[640px]" data-reveal>
          Same objective. Different division of labor.
        </h2>

        {/* Table for tablet and desktop */}
        <div className="mt-10 hidden overflow-hidden rounded-[10px] border border-line md:block" data-reveal>
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">Who is responsible for each part of the work in each engagement model</caption>
            <thead>
              <tr>
                <th scope="col" className="bg-[#0b0b0b] px-5 py-4">
                  <span className="t-label text-fg-muted">Responsibility</span>
                </th>
                {cols.map((c) => (
                  <th scope="col" key={c.key} className="bg-surface-2 px-5 py-4 text-[14px] font-semibold text-fg">
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {comparisonRows.map((r) => (
                <tr key={r.label} className="border-t border-line">
                  <th scope="row" className="bg-[#0b0b0b] px-5 py-3.5 text-[14px] font-medium text-fg-2">
                    {r.label}
                  </th>
                  {cols.map((c) => (
                    <td key={c.key} className="px-5 py-3.5 text-[14px] text-fg">
                      {r[c.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Stacked panels for mobile */}
        <div className="mt-8 space-y-4 md:hidden">
          {cols.map((c) => (
            <div key={c.key} className="overflow-hidden rounded-[10px] border border-line">
              <h3 className="bg-surface-2 px-4 py-3 text-[15px] font-semibold text-fg">{c.label}</h3>
              <dl>
                {comparisonRows.map((r) => (
                  <div key={r.label} className="flex justify-between gap-4 border-t border-line px-4 py-3">
                    <dt className="text-[14px] text-fg-muted">{r.label}</dt>
                    <dd className="text-[14px] text-fg">{r[c.key]}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
