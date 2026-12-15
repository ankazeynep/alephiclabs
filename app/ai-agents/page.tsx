import { BarChart3, Check, FileText, Headset, Inbox, Search, UserCheck } from "lucide-react";
import Container from "@/components/layout/Container";
import BookCallButton from "@/components/conversion/BookCallButton";
import AgentHeroDiagram from "@/components/diagrams/AgentHeroDiagram";
import ChatbotVsAgentDiagram from "@/components/diagrams/ChatbotVsAgentDiagram";
import ExecutionWorkflow from "@/components/diagrams/ExecutionWorkflow";
import AutonomyChart from "@/components/charts/AutonomyChart";
import TileGrid, { type Tile } from "@/components/sections/TileGrid";
import ClosingConversion from "@/components/sections/ClosingConversion";
import JsonLd from "@/components/seo/JsonLd";
import { serviceSchema } from "@/lib/schema";
import { buildMetadata, pageMeta } from "@/lib/site";

export const metadata = buildMetadata("ai-agents");

const roles: Tile[] = [
  {
    title: "Inbox and requests",
    Icon: Inbox,
    body: "Reads incoming email and form submissions, sorts them by type and urgency, then routes or answers them.",
  },
  {
    title: "Lead qualification",
    Icon: UserCheck,
    body: "Researches new leads, scores them against your criteria and books the promising ones into your sales calendar.",
  },
  {
    title: "Customer support",
    Icon: Headset,
    body: "Answers common questions from your own documentation and hands complex cases to a person, with full context.",
  },
  {
    title: "Reporting",
    Icon: BarChart3,
    body: "Pulls numbers from your tools, assembles the weekly report and flags anything unusual.",
  },
  {
    title: "Document processing",
    Icon: FileText,
    body: "Extracts details from invoices, contracts and forms, checks them and enters them where they belong.",
  },
  {
    title: "Research and data entry",
    Icon: Search,
    body: "Gathers information from the web and your systems, and keeps your records complete and up to date.",
  },
];

const stages = [
  { n: "01", name: "Map", work: ["Workflow review", "Choosing the right tasks"] },
  { n: "02", name: "Design", work: ["Access and guardrails", "Human approval points"] },
  { n: "03", name: "Build", work: ["Integration with your tools", "Testing on real cases"] },
  { n: "04", name: "Run", work: ["Monitoring and maintenance", "Ongoing improvement"] },
];

const guardrails = [
  "Access limited to what the job needs.",
  "Human approval for consequential actions.",
  "A full log of every action the agent takes.",
  "Monitoring and alerts when something looks off.",
];

export default function AiAgentsPage() {
  return (
    <>
      {/* Hero */}
      <section aria-labelledby="ag-hero-title" style={{ background: "var(--gradient-hero)" }}>
        <Container className="grid-site items-center pb-12 pt-12 md:pb-16 md:pt-[72px] lg:min-h-[510px]">
          <div className="col-span-4 md:col-span-6 lg:col-span-6 xl:col-span-5">
            <p className="eyebrow hero-in mb-5" style={{ ["--i" as string]: 0 }}>
              AI AGENTS
            </p>
            <h1 id="ag-hero-title" className="t-h1-home hero-in mb-5" style={{ ["--i" as string]: 1 }}>
              AI that does the work.
              <br /> Not just the talking.
            </h1>
            <p className="t-hero hero-in mb-7 max-w-[420px] text-fg-2" style={{ ["--i" as string]: 2 }}>
              We design, build and run custom AI agents that take on real tasks in your business, inside the tools you
              already use. Then we make sure they keep working.
            </p>
            <div className="hero-in" style={{ ["--i" as string]: 3 }}>
              <BookCallButton className="w-full xs:w-auto" />
            </div>
          </div>
          <div className="col-span-4 mt-8 md:col-span-6 lg:col-span-6 lg:col-start-7 lg:mt-0">
            <AgentHeroDiagram />
          </div>
        </Container>
      </section>

      {/* What an agent is */}
      <section aria-labelledby="ag-what-title" className="section bg-bg">
        <Container className="grid-site items-center gap-y-10">
          <div className="col-span-4 md:col-span-6 lg:col-span-5 lg:pr-6" data-reveal>
            <h2 id="ag-what-title" className="t-h2">
              More than a chatbot.
            </h2>
            <div className="t-body mt-5 space-y-4 text-fg-2">
              <p>
                A chatbot answers questions. An agent gets things done: it reads a request, works out the steps, uses
                your tools and checks the result, asking a person to sign off when it matters.
              </p>
              <p>
                Think of it as a new team member for well-defined, repetitive work. It works around the clock, and every
                action it takes is logged.
              </p>
            </div>
          </div>
          <div className="col-span-4 md:col-span-6 lg:col-span-6 lg:col-start-7">
            <ChatbotVsAgentDiagram />
          </div>
        </Container>
      </section>

      {/* Roles */}
      <section aria-labelledby="ag-roles-title" className="section bg-bg-2">
        <Container>
          <div className="max-w-[640px]" data-reveal>
            <h2 id="ag-roles-title" className="t-h2">
              What an agent can take on.
            </h2>
            <p className="t-body mt-4 text-fg-2">
              Agents do their best work on tasks that repeat, follow clear rules and span several tools. These are
              common starting points. Every agent we build is designed around your workflow.
            </p>
          </div>
          <TileGrid items={roles} className="mt-10" />
        </Container>
      </section>

      {/* How we deliver */}
      <section aria-labelledby="ag-process-title" className="section bg-bg">
        <Container>
          <div className="max-w-[680px]" data-reveal>
            <h2 id="ag-process-title" className="t-h2">
              We build it. We keep it running.
            </h2>
            <div className="t-body mt-4 space-y-4 text-fg-2">
              <p>
                An agent is not a one-off install. Your tools change, your processes change and the AI models underneath
                change too. We stay on to monitor, maintain and improve every agent we deploy.
              </p>
              <p>
                Our founder builds AI infrastructure at enterprise scale in his day-to-day work. We bring the same
                standards to businesses of every size.
              </p>
            </div>
          </div>
          <div className="mt-10">
            <ExecutionWorkflow
              stages={stages}
              caption="Four-stage AI agent delivery with a feedback loop. 01 Map: workflow review, choosing the right tasks. 02 Design: access and guardrails, human approval points. 03 Build: integration with your tools, testing on real cases. 04 Run: monitoring and maintenance, ongoing improvement. Run feeds back into Map."
            />
          </div>
        </Container>
      </section>

      {/* Trust */}
      <section aria-labelledby="ag-trust-title" className="section bg-bg-2">
        <Container className="grid-site items-center gap-y-10">
          <div className="col-span-4 md:col-span-6 lg:col-span-5 lg:pr-6" data-reveal>
            <h2 id="ag-trust-title" className="t-h2">
              Autonomy is earned.
            </h2>
            <div className="t-body mt-5 space-y-4 text-fg-2">
              <p>
                New agents start with a person approving their work. As an agent proves reliable on your real tasks, we
                widen what it can do on its own.
              </p>
              <p>
                Anything consequential, such as paying an invoice or contacting a customer for the first time, can
                always require sign-off.
              </p>
            </div>
            <ul className="mt-6 space-y-2.5">
              {guardrails.map((g) => (
                <li key={g} className="flex items-start gap-2.5 text-[14px] leading-[1.5] text-fg-2">
                  <Check size={14} strokeWidth={1.5} aria-hidden="true" className="mt-[4px] flex-none text-fg-muted" />
                  {g}
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <BookCallButton className="w-full xs:w-auto" />
            </div>
          </div>
          <div className="col-span-4 md:col-span-6 lg:col-span-7" data-reveal>
            <AutonomyChart />
          </div>
        </Container>
      </section>

      <div className="bg-bg pt-20 max-md:pt-12" />
      <ClosingConversion
        title="Have a task in mind?"
        body="Tell us what takes up your team's time. We'll tell you whether an agent can take it on."
        audit={false}
      />
      <JsonLd
        data={serviceSchema({
          name: "Custom AI agents",
          serviceType: "AI agent design, development and management",
          path: "/ai-agents",
          description: pageMeta["ai-agents"].description,
        })}
      />
    </>
  );
}
