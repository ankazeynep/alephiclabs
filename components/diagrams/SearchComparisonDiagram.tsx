import DiagramCanvas, { type EdgeSpec, type SignalSpec } from "./DiagramCanvas";

const rows = [
  {
    key: "seo",
    acronym: "SEO",
    name: "Search Engine Optimization",
    steps: ["Search query", "Search results", "Website visit", "Discovery"],
  },
  {
    key: "aeo",
    acronym: "AEO",
    name: "Answer Engine Optimization",
    steps: ["Question", "Relevant information", "Direct answer", "Answer visibility"],
  },
  {
    key: "geo",
    acronym: "GEO",
    name: "Generative Engine Optimization",
    steps: ["Question", "Relevant sources", "Generated response", "Brand visibility"],
  },
];

const edges: EdgeSpec[] = rows.flatMap((r) =>
  [0, 1, 2].map((i) => ({ id: `${r.key}-${i}`, from: `${r.key}-${i}`, to: `${r.key}-${i + 1}` })),
);

const signals: SignalSpec[] = rows.map((r, i) => ({
  id: `sig-${r.key}`,
  edges: [0, 1, 2].map((n) => `${r.key}-${n}`),
  duration: 1600,
  delay: 300 + i * 1700,
  once: true,
}));

export default function SearchComparisonDiagram() {
  return (
    <figure className="w-full" data-reveal>
      <div className="panel-illustration tech-grid p-5 sm:p-6">
        <p className="sr-only">
          Comparison of three approaches. SEO: search query, search results, website visit, discovery. AEO:
          question, relevant information, direct answer, answer visibility. GEO: question, relevant sources,
          generated response, brand visibility.
        </p>
        <DiagramCanvas edges={edges} signals={signals} className="cmp-d">
          <div className="space-y-5">
            {rows.map((r) => (
              <div key={r.key} className="cmp-row">
                <div className="cmp-label">
                  <p className="text-[13px] font-semibold leading-[1.3] tracking-[0.01em] text-fg">{r.acronym}</p>
                  <p className="mt-0.5 text-[11px] leading-[1.35] text-fg-muted">{r.name}</p>
                </div>
                <ol className="cmp-steps">
                  {r.steps.map((s, i) => (
                    <li
                      key={s}
                      data-node={`${r.key}-${i}`}
                      className={`d-node flex min-h-[46px] items-center justify-center px-2 py-2 text-center text-[12px] leading-[1.3] ${
                        i === 3 ? "d-node-final text-fg" : "text-fg-2"
                      }`}
                    >
                      {s}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </DiagramCanvas>
      </div>
      <figcaption className="t-caption mt-3 text-fg-muted">Different objectives. Considerable overlap.</figcaption>
    </figure>
  );
}
