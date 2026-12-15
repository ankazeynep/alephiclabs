import { Calendar, Check, Clock, Database, FileText, Inbox, Mail } from "lucide-react";
import DiagramCanvas, { type EdgeSpec, type PulseSpec, type SignalSpec } from "./DiagramCanvas";

const tools = [
  { id: "t1", label: "Email", Icon: Mail },
  { id: "t2", label: "CRM", Icon: Database },
  { id: "t3", label: "Documents", Icon: FileText },
  { id: "t4", label: "Calendar", Icon: Calendar },
];

const log = [
  { label: "Request read and sorted", done: true },
  { label: "Customer found in CRM", done: true },
  { label: "Quote drafted from price list", done: true },
  { label: "Sent to you for approval", done: false },
];

const CYCLE = 8000;

const edges: EdgeSpec[] = [
  ...tools.map((t) => ({ id: `r-${t.id}`, from: "req", to: t.id, fromSide: "bottom" as const, toSide: "top" as const, arrow: false, muted: true })),
  ...tools.map((t) => ({ id: `${t.id}-a`, from: t.id, to: "agent", fromSide: "bottom" as const, toSide: "top" as const })),
  { id: "a-log", from: "agent", to: "log", fromSide: "bottom", toSide: "top" },
];

const compactEdges: EdgeSpec[] = [
  { id: "r-a", from: "req", to: "agent", fromSide: "bottom", toSide: "top", arrow: false },
  { id: "t1-a", from: "t1", to: "agent", fromSide: "right", toSide: "top", arrow: false },
  { id: "t2-a", from: "t2", to: "agent", fromSide: "left", toSide: "top", arrow: false },
  { id: "t3-a", from: "t3", to: "agent", fromSide: "right", toSide: "top", arrow: false },
  { id: "t4-a", from: "t4", to: "agent", fromSide: "left", toSide: "top" },
  { id: "a-log", from: "agent", to: "log", fromSide: "bottom", toSide: "top" },
];

const signals: SignalSpec[] = tools.map((t, i) => ({
  id: `sig-${t.id}`,
  edges: [`${t.id}-a`],
  duration: 2800,
  cycle: CYCLE,
  delay: i * 350,
  accent: i === 1,
}));

const pulses: PulseSpec[] = [
  {
    target: "agent",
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
    target: "log",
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

export default function AgentHeroDiagram() {
  return (
    <figure className="panel-illustration tech-grid hero-fade mx-auto w-full max-w-[560px] lg:mx-0 lg:ml-auto">
      <figcaption className="sr-only">
        Conceptual diagram. A new request, a quote for 40 units, reaches an AI agent. The agent works across email, the
        CRM, documents and the calendar, and keeps a task log: request read and sorted, customer found in the CRM,
        quote drafted from the price list, and sent to a person for approval.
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
          <div data-node="req" className="d-node flex w-full max-w-[260px] items-center gap-2.5 px-3 py-2.5">
            <Inbox size={14} strokeWidth={1.5} aria-hidden="true" className="flex-none text-fg-muted" />
            <p className="text-[12px] leading-[1.35] text-fg">New request: a quote for 40 units.</p>
          </div>

          <ul className="hero-sources mt-7 w-full">
            {tools.map(({ id, label, Icon }) => (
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

          <div data-node="agent" data-pulse="agent" className="hero-ai mt-7">
            <span className="d-label tracking-[0.06em] text-fg">AI AGENT</span>
          </div>

          <div
            data-node="log"
            data-pulse="log"
            className="mt-6 w-full max-w-[290px] rounded-[8px] border border-line bg-[#111111] p-3"
          >
            <p className="d-label mb-2.5 text-fg-muted">Illustrative task log</p>
            <ol className="space-y-1.5">
              {log.map((l) => (
                <li
                  key={l.label}
                  className={`flex items-center gap-2.5 rounded-[6px] border px-2.5 py-2 ${
                    l.done ? "border-[#2A2A2A] bg-[#141414]" : "border-[#6A6A6A] bg-[#191919]"
                  }`}
                >
                  {l.done ? (
                    <Check size={13} strokeWidth={1.5} aria-hidden="true" className="flex-none text-fg-3" />
                  ) : (
                    <Clock size={13} strokeWidth={1.5} aria-hidden="true" className="flex-none text-fg" />
                  )}
                  <span className={`text-[12px] leading-none ${l.done ? "text-fg-muted" : "text-fg"}`}>{l.label}</span>
                  {!l.done && <span className="accent-dot ml-auto" aria-hidden="true" />}
                </li>
              ))}
            </ol>
          </div>

          <p className="mt-auto pt-4 text-center text-[11px] leading-[1.4] text-fg-3">
            Conceptual illustration of an AI agent at work.
          </p>
        </div>
      </DiagramCanvas>
    </figure>
  );
}
