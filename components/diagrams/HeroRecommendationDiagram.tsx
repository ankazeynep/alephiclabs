import { BookOpen, Building2, Globe, Newspaper, Search, Star } from "lucide-react";
import DiagramCanvas, { type EdgeSpec, type PulseSpec, type SignalSpec } from "./DiagramCanvas";

const sources = [
  { id: "s1", label: "Website", Icon: Globe },
  { id: "s2", label: "Reviews", Icon: Star },
  { id: "s3", label: "Publications", Icon: Newspaper },
  { id: "s4", label: "Directories", Icon: BookOpen },
];

const answers = [
  { label: "Your business", lines: [64, 42], featured: true },
  { label: "Alternative A", lines: [52, 36], featured: false },
  { label: "Alternative B", lines: [46, 30], featured: false },
];

const CYCLE = 8000;

const edges: EdgeSpec[] = [
  ...sources.map((s) => ({ id: `q-${s.id}`, from: "q", to: s.id, fromSide: "bottom" as const, toSide: "top" as const, arrow: false, muted: true })),
  ...sources.map((s) => ({ id: `${s.id}-ai`, from: s.id, to: "ai", fromSide: "bottom" as const, toSide: "top" as const })),
  { id: "ai-ans", from: "ai", to: "ans", fromSide: "bottom", toSide: "top" },
];

// Two-column source grid on narrow panels: sources join a central spine.
const compactEdges: EdgeSpec[] = [
  { id: "q-ai", from: "q", to: "ai", fromSide: "bottom", toSide: "top", arrow: false },
  { id: "s1-ai", from: "s1", to: "ai", fromSide: "right", toSide: "top", arrow: false },
  { id: "s2-ai", from: "s2", to: "ai", fromSide: "left", toSide: "top", arrow: false },
  { id: "s3-ai", from: "s3", to: "ai", fromSide: "right", toSide: "top", arrow: false },
  { id: "s4-ai", from: "s4", to: "ai", fromSide: "left", toSide: "top" },
  { id: "ai-ans", from: "ai", to: "ans", fromSide: "bottom", toSide: "top" },
];

const signals: SignalSpec[] = sources.map((s, i) => ({
  id: `sig-${s.id}`,
  edges: [`${s.id}-ai`],
  duration: 2800,
  cycle: CYCLE,
  delay: i * 350,
  accent: i === 1,
}));

const pulses: PulseSpec[] = [
  {
    target: "ai",
    cycle: CYCLE,
    keyframes: [
      { offset: 0, borderColor: "#464646" },
      { offset: 0.47, borderColor: "#464646" },
      { offset: 0.52, borderColor: "#D9D9D9" },
      { offset: 0.64, borderColor: "#D9D9D9" },
      { offset: 0.74, borderColor: "#464646" },
      { offset: 1, borderColor: "#464646" },
    ],
  },
  {
    target: "ans",
    cycle: CYCLE,
    keyframes: [
      { offset: 0, opacity: 0.65, borderColor: "#303030" },
      { offset: 0.55, opacity: 0.65, borderColor: "#303030" },
      { offset: 0.62, opacity: 1, borderColor: "#5A5A5A" },
      { offset: 0.88, opacity: 1, borderColor: "#5A5A5A" },
      { offset: 0.97, opacity: 0.65, borderColor: "#303030" },
      { offset: 1, opacity: 0.65, borderColor: "#303030" },
    ],
  },
];

export default function HeroRecommendationDiagram() {
  return (
    <figure className="panel-illustration tech-grid hero-fade mx-auto w-full max-w-[560px] lg:mx-0 lg:ml-auto">
      <figcaption className="sr-only">
        Conceptual diagram. A question, “What are the best options for my business?”, is answered by an AI system
        that draws on four kinds of sources: websites, reviews, publications and directories. The illustrative
        answer lists your business first, followed by Alternative A and Alternative B.
      </figcaption>
      <DiagramCanvas
        edges={edges}
        signals={signals}
        pulses={pulses}
        compactEdges={compactEdges}
        compactBelow={440}
        className="hero-d"
      >
        <div className="flex flex-col items-center px-4 pb-3 pt-5 sm:px-6 sm:pt-6 lg:min-h-[400px]">
          <div data-node="q" className="d-node flex w-full max-w-[250px] items-center gap-2.5 px-3 py-2.5">
            <Search size={14} strokeWidth={1.5} aria-hidden="true" className="flex-none text-fg-muted" />
            <p className="text-[12px] leading-[1.35] text-fg">What are the best options for my business?</p>
          </div>

          <ul className="hero-sources mt-7 w-full">
            {sources.map(({ id, label, Icon }) => (
              <li
                key={id}
                data-node={id}
                className="d-node flex flex-col items-center justify-center gap-1.5 px-2 py-2.5 text-center"
              >
                <Icon size={14} strokeWidth={1.5} aria-hidden="true" className="text-fg-2" />
                <span className="d-label text-fg-2">{label}</span>
              </li>
            ))}
          </ul>

          <div data-node="ai" data-pulse="ai" className="hero-ai mt-7">
            <span className="d-label tracking-[0.06em] text-fg">AI SYSTEM</span>
          </div>

          <div
            data-node="ans"
            data-pulse="ans"
            className="mt-6 w-full max-w-[290px] rounded-[8px] border border-line bg-[#111111] p-3"
          >
            <p className="d-label mb-2.5 text-fg-muted">Illustrative AI answer</p>
            <ol className="space-y-1.5">
              {answers.map((a) => (
                <li
                  key={a.label}
                  className={`flex items-center gap-2.5 rounded-[6px] border px-2.5 py-2 ${
                    a.featured ? "border-[#6A6A6A] bg-[#191919]" : "border-[#2A2A2A] bg-[#141414]"
                  }`}
                >
                  <Building2
                    size={14}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className={a.featured ? "flex-none text-fg" : "flex-none text-fg-3"}
                  />
                  <span className={`text-[12px] leading-none ${a.featured ? "text-fg" : "text-fg-muted"}`}>
                    {a.label}
                  </span>
                  <span className="ml-auto flex flex-col items-end gap-[3px]" aria-hidden="true">
                    {a.lines.map((w) => (
                      <span key={w} className="block h-[2px] rounded-full bg-[#3A3A3A]" style={{ width: w * 0.9 }} />
                    ))}
                  </span>
                  {a.featured && <span className="accent-dot" aria-hidden="true" />}
                </li>
              ))}
            </ol>
          </div>

          <p className="mt-auto pt-4 text-center text-[11px] leading-[1.4] text-fg-3">
            Conceptual illustration, not an actual AI search result.
          </p>
        </div>
      </DiagramCanvas>
    </figure>
  );
}
