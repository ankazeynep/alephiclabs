import DiagramCanvas, { type EdgeSpec, type SignalSpec } from "./DiagramCanvas";

const steps = [
  { n: "01", title: "Research", caption: "Understand the market." },
  { n: "02", title: "Hypothesize", caption: "Identify the opportunity." },
  { n: "03", title: "Execute", caption: "Put it to the test." },
  { n: "04", title: "Measure", caption: "Look at what changed." },
  { n: "05", title: "Iterate", caption: "Do more of what works." },
];

const chain: EdgeSpec[] = [0, 1, 2, 3].map((i) => ({ id: `m${i}`, from: `m${i}`, to: `m${i + 1}` }));
const edges: EdgeSpec[] = [...chain, { id: "back", from: "m4", to: "m0", route: "over", offset: 22, muted: true }];
const compactEdges: EdgeSpec[] = [
  ...chain,
  { id: "back", from: "m4", to: "m0", route: "outside-left", offset: 18, muted: true },
];
const signals: SignalSpec[] = [
  { id: "loop", edges: ["m0", "m1", "m2", "m3", "back"], duration: 10000, fade: false },
];

export default function MethodologyDiagram() {
  return (
    <figure className="panel-diagram px-5 py-8 sm:px-8" data-reveal>
      <figcaption className="sr-only">
        A five-step cycle: 01 Research, understand the market. 02 Hypothesize, identify the opportunity. 03
        Execute, put it to the test. 04 Measure, look at what changed. 05 Iterate, do more of what works. Then back
        to Research.
      </figcaption>
      <DiagramCanvas edges={edges} compactEdges={compactEdges} compactBelow={720} signals={signals} className="meth-d">
        <ol className="meth-list">
          {steps.map((s, i) => (
            <li key={s.n} className="meth-step">
              <div data-node={`m${i}`} className={`d-node meth-node px-3.5 py-3 ${i === 0 ? "border-[#6a6a6a]" : ""}`}>
                <span className="d-label text-fg-3">{s.n} /</span>{" "}
                <span className="text-[13px] font-semibold text-fg">{s.title}</span>
              </div>
              <p className="t-caption text-fg-muted">{s.caption}</p>
            </li>
          ))}
        </ol>
      </DiagramCanvas>
    </figure>
  );
}
