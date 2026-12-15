import DiagramCanvas, { type EdgeSpec, type SignalSpec } from "./DiagramCanvas";

const chatbot = ["Question", "Answer"];
const agent = ["Request", "Works out the steps", "Uses your tools", "Checks the result", "Task done"];

const edges: EdgeSpec[] = [
  { id: "c0", from: "c0", to: "c1", fromSide: "bottom", toSide: "top", muted: true },
  ...agent.slice(0, -1).map((_, i) => ({
    id: `a${i}`,
    from: `a${i}`,
    to: `a${i + 1}`,
    fromSide: "bottom" as const,
    toSide: "top" as const,
  })),
];

const signals: SignalSpec[] = [
  { id: "flow", edges: agent.slice(0, -1).map((_, i) => `a${i}`), duration: 5200, cycle: 7000, accent: true },
];

/** A chatbot stops at an answer; an agent carries the task through to done. */
export default function ChatbotVsAgentDiagram() {
  return (
    <figure className="panel-illustration tech-grid px-5 py-7 sm:px-8 sm:py-9" data-reveal>
      <figcaption className="sr-only">
        Comparison. A chatbot goes from a question to an answer, and the work is still yours. An agent goes from a
        request to working out the steps, using your tools, checking the result and finishing the task.
      </figcaption>
      <DiagramCanvas edges={edges} signals={signals}>
        <div className="grid grid-cols-2 gap-6 sm:gap-10">
          <div className="flex flex-col items-stretch">
            <p className="d-label mb-4 text-fg-muted">Chatbot</p>
            <ol className="flex flex-col gap-6">
              {chatbot.map((s, i) => (
                <li key={s} data-node={`c${i}`} className="d-node px-3 py-2.5 text-[13px] leading-[1.3] text-fg-2">
                  {s}
                </li>
              ))}
            </ol>
            <p className="mt-4 text-[12px] leading-[1.45] text-fg-3">The work is still yours.</p>
          </div>
          <div className="flex flex-col items-stretch">
            <p className="d-label mb-4 flex items-center gap-2 text-fg">
              AI agent <span className="accent-dot" aria-hidden="true" />
            </p>
            <ol className="flex flex-col gap-6">
              {agent.map((s, i) => (
                <li
                  key={s}
                  data-node={`a${i}`}
                  className={`d-node px-3 py-2.5 text-[13px] leading-[1.3] ${
                    i === agent.length - 1 ? "d-node-final font-medium text-fg" : "text-fg-2"
                  }`}
                >
                  {s}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </DiagramCanvas>
    </figure>
  );
}
