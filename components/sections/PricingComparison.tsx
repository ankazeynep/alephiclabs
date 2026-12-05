import Container from "@/components/layout/Container";
import EmploymentCostChart from "@/components/charts/EmploymentCostChart";
import { inHouseCosts, inHouseTotal, usd } from "@/lib/pricing";

export default function PricingComparison() {
  return (
    <section aria-labelledby="inhouse-title" className="section bg-bg-2">
      <Container>
        <div className="max-w-[680px]" data-reveal>
          <h2 id="inhouse-title" className="t-h2">
            Not quite what you wanted to spend? Neither is {usd(inHouseTotal)}.
          </h2>
          <p className="t-body mt-4 text-fg-2">
            Hiring someone in-house can make perfect sense. It can also get expensive rather quickly.
          </p>
        </div>
        <div className="mt-10" data-reveal>
          <EmploymentCostChart />
        </div>
        <details className="disclosure mt-6 border-y border-line" data-reveal>
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-semibold text-fg">
            How we calculated it
            <span aria-hidden="true" className="disclosure-icon text-fg-muted" />
          </summary>
          <div className="pb-6">
            <table className="w-full max-w-[640px] border-collapse text-left">
              <caption className="sr-only">Illustrative annual cost of an in-house US-based GEO specialist</caption>
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className="t-label py-2 font-normal text-fg-muted">
                    Cost category
                  </th>
                  <th scope="col" className="t-label py-2 text-right font-normal text-fg-muted">
                    Annual assumption
                  </th>
                </tr>
              </thead>
              <tbody>
                {inHouseCosts.map((c) => (
                  <tr key={c.label} className="border-b border-line-subtle">
                    <th scope="row" className="py-2.5 pr-4 text-[14px] font-normal text-fg-2">
                      {c.label}
                    </th>
                    <td className="t-label py-2.5 text-right text-[13px] text-fg">{usd(c.amount)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row" className="pt-3 text-[14px] font-semibold text-fg">
                    Total
                  </th>
                  <td className="t-label pt-3 text-right text-[13px] font-medium text-fg">{usd(inHouseTotal)}</td>
                </tr>
              </tfoot>
            </table>
            <p className="t-caption mt-4 max-w-[640px] text-fg-muted">
              These are illustrative planning assumptions, not universal employment costs.
            </p>
          </div>
        </details>
        <p className="t-caption mt-5 max-w-[760px] text-fg-muted">
          Based on an illustrative US employment scenario. Actual employment costs, benefits, software expenses and
          agency fees vary. An agency engagement and a full-time employee also differ in scope, capacity and
          responsibilities.
        </p>
      </Container>
    </section>
  );
}
