import { Briefcase, Clapperboard, Search, Target, Users } from "lucide-react";
import DiagramCanvas, { type EdgeSpec, type PulseSpec, type SignalSpec } from "./DiagramCanvas";

const platforms = [
  { id: "p1", label: "Google Ads", Icon: Search },
  { id: "p2", label: "Meta Ads", Icon: Users },
  { id: "p3", label: "LinkedIn Ads", Icon: Briefcase },
  { id: "p4", label: "TikTok Ads", Icon: Clapperboard },
];

const allocation = [
  { label: "Google Ads", share: 44, featured: true },
  { label: "Meta Ads", share: 31, featured: false },
  { label: "LinkedIn Ads", share: 17, featured: false },
  { label: "TikTok Ads", share: 8, featured: false },
];

const CYCLE = 8000;

const edges: EdgeSpec[] = [
  ...platforms.map((p) => ({ id: `g-${p.id}`, from: "goal", to: p.id, fromSide: "bottom" as const, toSide: "top" as const, arrow: false, muted: true })),
  ...platforms.map((p) => ({ id: `${p.id}-m`, from: p.id, to: "m", fromSide: "bottom" as const, toSide: "top" as const })),
  { id: "m-alloc", from: "m", to: "alloc", fromSide: "bottom", toSide: "top" },
];

const compactEdges: EdgeSpec[] = [
  { id: "g-m", from: "goal", to: "m", fromSide: "bottom", toSide: "top", arrow: false },
  { id: "p1-m", from: "p1", to: "m", fromSide: "right", toSide: "top", arrow: false },
  { id: "p2-m", from: "p2", to: "m", fromSide: "left", toSide: "top", arrow: false },
  { id: "p3-m", from: "p3", to: "m", fromSide: "right", toSide: "top", arrow: false },
  { id: "p4-m", from: "p4", to: "m", fromSide: "left", toSide: "top" },
  { id: "m-alloc", from: "m", to: "alloc", fromSide: "bottom", toSide: "top" },
];

const signals: SignalSpec[] = platforms.map((p, i) => ({
  id: `sig-${p.id}`,
  edges: [`${p.id}-m`],
  duration: 2800,
  cycle: CYCLE,
  delay: i * 350,
  accent: i === 0,
}));

const pulses: PulseSpec[] = [
  {
    target: "m",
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
    target: "alloc",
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

export default function PaidMediaHeroDiagram() {
  return (
    <figure className="panel-illustration tech-grid hero-fade mx-auto w-full max-w-[560px] lg:mx-0 lg:ml-auto">
      <figcaption className="sr-only">
        Conceptual diagram. A business goal, more customers for every dollar spent, guides campaigns on Google Ads,
        Meta Ads, LinkedIn Ads and TikTok Ads. Results from all four flow into one measurement layer, which sets an
        illustrative budget split: Google Ads 44%, Meta Ads 31%, LinkedIn Ads 17% and TikTok Ads 8%.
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
          <div data-node="goal" className="d-node flex w-full max-w-[260px] items-center gap-2.5 px-3 py-2.5">
            <Target size={14} strokeWidth={1.5} aria-hidden="true" className="flex-none text-fg-muted" />
            <p className="text-[12px] leading-[1.35] text-fg">Goal: more customers for every dollar spent.</p>
          </div>

          <ul className="hero-sources mt-7 w-full">
            {platforms.map(({ id, label, Icon }) => (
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

          <div data-node="m" data-pulse="m" className="hero-ai mt-7 !w-[124px]">
            <span className="d-label tracking-[0.06em] text-fg">MEASUREMENT</span>
          </div>

          <div
            data-node="alloc"
            data-pulse="alloc"
            className="mt-6 w-full max-w-[290px] rounded-[8px] border border-line bg-[#111111] p-3"
          >
            <p className="d-label mb-2.5 text-fg-muted">Illustrative budget split</p>
            <ol className="space-y-2">
              {allocation.map((a) => (
                <li key={a.label} className="grid grid-cols-[84px_minmax(0,1fr)_30px] items-center gap-2.5">
                  <span className={`flex items-center gap-1.5 text-[12px] leading-none ${a.featured ? "text-fg" : "text-fg-muted"}`}>
                    {a.label}
                  </span>
                  <span className="relative block h-[6px] overflow-hidden rounded-[2px] bg-[#1c1c1c]" aria-hidden="true">
                    <span
                      className="absolute inset-y-0 left-0 rounded-[2px]"
                      style={{ width: `${(a.share / allocation[0].share) * 100}%`, background: a.featured ? "#D9D9D9" : "#4A4A4A" }}
                    />
                  </span>
                  <span className={`d-label text-right ${a.featured ? "text-fg" : "text-fg-muted"}`}>{a.share}%</span>
                </li>
              ))}
            </ol>
          </div>

          <p className="mt-auto pt-4 text-center text-[11px] leading-[1.4] text-fg-3">
            Conceptual illustration, not client data.
          </p>
        </div>
      </DiagramCanvas>
    </figure>
  );
}
