import { Bot, Megaphone, Sparkles, Target, TrendingDown, TrendingUp } from "lucide-react";
import DiagramCanvas, { type EdgeSpec, type PulseSpec, type SignalSpec } from "./DiagramCanvas";

const practices = [
  { id: "s1", label: "GEO & AEO", Icon: Sparkles },
  { id: "s2", label: "Paid Media", Icon: Megaphone },
  { id: "s3", label: "AI Agents", Icon: Bot },
];

const measures = [
  { label: "AI recommendations", up: true },
  { label: "Cost per customer", up: false },
  { label: "Hours back for your team", up: true },
];

const CYCLE = 8000;

const edges: EdgeSpec[] = [
  ...practices.map((p) => ({ id: `g-${p.id}`, from: "goal", to: p.id, fromSide: "bottom" as const, toSide: "top" as const, arrow: false, muted: true })),
  ...practices.map((p) => ({ id: `${p.id}-e`, from: p.id, to: "ev", fromSide: "bottom" as const, toSide: "top" as const })),
  { id: "e-m", from: "ev", to: "measures", fromSide: "bottom", toSide: "top" },
];

const signals: SignalSpec[] = practices.map((p, i) => ({
  id: `sig-${p.id}`,
  edges: [`${p.id}-e`],
  duration: 2800,
  cycle: CYCLE,
  delay: i * 400,
  accent: i === 0,
}));

const pulses: PulseSpec[] = [
  {
    target: "ev",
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
    target: "measures",
    cycle: CYCLE,
    keyframes: [
      { offset: 0, opacity: 0.7, borderColor: "#303030" },
      { offset: 0.55, opacity: 0.7, borderColor: "#303030" },
      { offset: 0.62, opacity: 1, borderColor: "#5A5A5A" },
      { offset: 0.88, opacity: 1, borderColor: "#5A5A5A" },
      { offset: 0.97, opacity: 0.7, borderColor: "#303030" },
      { offset: 1, opacity: 0.7, borderColor: "#303030" },
    ],
  },
];

/** Home hero: one growth goal, three services, one standard of evidence. */
export default function PracticesHeroDiagram() {
  return (
    <figure className="panel-illustration tech-grid hero-fade mx-auto w-full max-w-[560px] lg:mx-0 lg:ml-auto">
      <figcaption className="sr-only">
        Conceptual diagram. A business goal, to grow, is served by three services: GEO and AEO, paid media and AI
        agents. All three are judged on evidence, measured as AI recommendations going up, cost per customer going
        down and hours handed back to your team going up.
      </figcaption>
      <DiagramCanvas edges={edges} signals={signals} pulses={pulses} className="hero-d">
        <div className="flex flex-col items-center px-4 pb-3 pt-5 sm:px-6 sm:pt-6 lg:min-h-[400px]">
          <div data-node="goal" className="d-node flex w-full max-w-[240px] items-center gap-2.5 px-3 py-2.5">
            <Target size={14} strokeWidth={1.5} aria-hidden="true" className="flex-none text-fg-muted" />
            <p className="text-[12px] leading-[1.35] text-fg">Your goal: grow the business.</p>
          </div>

          <ul className="mt-7 grid w-full max-w-[420px] grid-cols-3 gap-2.5 sm:gap-4">
            {practices.map(({ id, label, Icon }) => (
              <li
                key={id}
                data-node={id}
                className="d-node flex flex-col items-center justify-center gap-1.5 px-2 py-3 text-center"
              >
                <Icon size={15} strokeWidth={1.5} aria-hidden="true" className="text-fg-2" />
                <span className="d-label text-fg-2">{label}</span>
              </li>
            ))}
          </ul>

          <div data-node="ev" data-pulse="ev" className="hero-ai mt-7 !w-[104px]">
            <span className="d-label tracking-[0.06em] text-fg">EVIDENCE</span>
          </div>

          <div
            data-node="measures"
            data-pulse="measures"
            className="mt-6 w-full max-w-[290px] rounded-[8px] border border-line bg-[#111111] p-3"
          >
            <p className="d-label mb-2.5 text-fg-muted">What we measure</p>
            <ul className="space-y-1.5">
              {measures.map((m, i) => {
                const Trend = m.up ? TrendingUp : TrendingDown;
                return (
                  <li
                    key={m.label}
                    className={`flex items-center gap-2.5 rounded-[6px] border px-2.5 py-2 ${
                      i === 0 ? "border-[#6A6A6A] bg-[#191919]" : "border-[#2A2A2A] bg-[#141414]"
                    }`}
                  >
                    <span className={`text-[12px] leading-none ${i === 0 ? "text-fg" : "text-fg-muted"}`}>{m.label}</span>
                    <Trend
                      size={14}
                      strokeWidth={1.5}
                      aria-hidden="true"
                      className={`ml-auto flex-none ${i === 0 ? "text-fg" : "text-fg-3"}`}
                    />
                  </li>
                );
              })}
            </ul>
          </div>

          <p className="mt-auto pt-4 text-center text-[11px] leading-[1.4] text-fg-3">Conceptual illustration.</p>
        </div>
      </DiagramCanvas>
    </figure>
  );
}
