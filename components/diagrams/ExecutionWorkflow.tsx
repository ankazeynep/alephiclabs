import DiagramCanvas, { type EdgeSpec, type SignalSpec } from "./DiagramCanvas";

export type WorkflowStage = { n: string; name: string; work: string[] };

const defaultStages: WorkflowStage[] = [
  { n: "01", name: "Discover", work: ["AI visibility auditing", "Competitive intelligence"] },
  { n: "02", name: "Plan", work: ["GEO & AEO strategy", "Opportunity prioritization"] },
  { n: "03", name: "Execute", work: ["Technical & content optimization", "Brand & off-site authority"] },
  { n: "04", name: "Improve", work: ["Performance monitoring", "Continuous experimentation"] },
];

const chain: EdgeSpec[] = [0, 1, 2].map((i) => ({ id: `x${i}`, from: `x${i}`, to: `x${i + 1}` }));
const edges: EdgeSpec[] = [...chain, { id: "fb", from: "x3", to: "x0", route: "under", offset: 26, muted: true }];
const compactEdges: EdgeSpec[] = [
  ...chain,
  { id: "fb", from: "x3", to: "x0", route: "outside-left", offset: 18, muted: true },
];
const signals: SignalSpec[] = [{ id: "flow", edges: ["x0", "x1", "x2", "fb"], duration: 12000, fade: false }];

const defaultCaption =
  "Four-stage workflow with a feedback loop. 01 Discover: AI visibility auditing and competitive intelligence. 02 Plan: GEO and AEO strategy and opportunity prioritization. 03 Execute: technical and content optimization, brand and off-site authority. 04 Improve: performance monitoring and continuous experimentation. Improve feeds back into Discover.";

/** Four stages joined left to right, with the last feeding back into the first. */
export default function ExecutionWorkflow({
  stages = defaultStages,
  caption = defaultCaption,
}: {
  stages?: WorkflowStage[];
  caption?: string;
}) {
  return (
    <figure className="panel-illustration tech-grid px-5 pb-8 pt-8 sm:px-8 min-[900px]:pb-12" data-reveal>
      <figcaption className="sr-only">{caption}</figcaption>
      <DiagramCanvas edges={edges} compactEdges={compactEdges} compactBelow={820} signals={signals} className="exec-d">
        <ol className="exec-list">
          {stages.map((s, i) => (
            <li key={s.n} data-node={`x${i}`} className="d-node exec-stage p-4">
              <p className="d-label text-fg-3">{s.n}</p>
              <h3 className="mt-1 text-[18px] font-semibold leading-[1.3] tracking-[-0.02em] text-fg">{s.name}</h3>
              <ul className="mt-3 space-y-1.5">
                {s.work.map((w) => (
                  <li key={w} className="flex gap-2 text-[13px] leading-[1.4] text-fg-2">
                    <span aria-hidden="true" className="mt-[7px] h-[3px] w-[3px] flex-none rounded-full bg-fg-3" />
                    {w}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </DiagramCanvas>
    </figure>
  );
}
