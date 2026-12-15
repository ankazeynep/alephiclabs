import Link from "next/link";
import { ArrowRight, Bot, Check, Megaphone, Sparkles } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Container from "@/components/layout/Container";
import BookCallButton from "@/components/conversion/BookCallButton";
import PracticesHeroDiagram from "@/components/diagrams/PracticesHeroDiagram";
import ExecutionWorkflow from "@/components/diagrams/ExecutionWorkflow";
import ClosingConversion from "@/components/sections/ClosingConversion";
import { buildMetadata } from "@/lib/site";

export const metadata = buildMetadata("home");

const practices: {
  n: string;
  name: string;
  href: string;
  Icon: LucideIcon;
  title: string;
  body: string;
  points: string[];
}[] = [
  {
    n: "01",
    name: "GEO & AEO",
    href: "/geo-aeo",
    Icon: Sparkles,
    title: "Be the answer. Not the alternative.",
    body: "Your customers are asking AI who to buy from. We make your business easier for AI systems to discover, understand and recommend.",
    points: [
      "Training, strategy consulting or end-to-end execution.",
      "Transparent, published pricing.",
      "A free GEO audit to see where you stand.",
    ],
  },
  {
    n: "02",
    name: "Paid Media",
    href: "/paid-media",
    Icon: Megaphone,
    title: "Pay for customers. Not for clicks.",
    body: "We plan, run and manage your advertising on Google, Meta, LinkedIn and more, and judge every campaign by what it brings into your business.",
    points: ["Tracking fixed before a dollar is spent.", "Budget that follows results.", "Reports in plain language."],
  },
  {
    n: "03",
    name: "AI Agents",
    href: "/ai-agents",
    Icon: Bot,
    title: "AI that does the work. Not just the talking.",
    body: "We design, build and run custom AI agents that take on real tasks in your business, inside the tools you already use.",
    points: [
      "Designed around your workflows.",
      "Human approval where it matters.",
      "Monitored and maintained after launch.",
    ],
  },
];

const stages = [
  { n: "01", name: "Measure", work: ["Where you stand today", "What success looks like"] },
  { n: "02", name: "Decide", work: ["What's worth doing", "What isn't"] },
  { n: "03", name: "Act", work: ["The work itself", "Tested, not assumed"] },
  { n: "04", name: "Learn", work: ["What worked and what didn't", "The next round of improvements"] },
];

const facts = [
  { figure: "5M+", text: "Users across the AI-powered mobile apps we build and operate ourselves." },
  { figure: "75%+", text: "Of those users are in the United States." },
  {
    figure: "6+ years",
    text: "Of industry experience behind our founder, built on a background in econometrics and applied statistics.",
  },
];

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section aria-labelledby="hero-title" style={{ background: "var(--gradient-hero)" }}>
        <Container className="grid-site items-center pb-12 pt-12 md:pb-16 md:pt-[72px] lg:min-h-[510px]">
          <div className="col-span-4 md:col-span-6 lg:col-span-6 xl:col-span-5">
            <p className="eyebrow hero-in mb-5" style={{ ["--i" as string]: 0 }}>
              GEO &amp; AEO · PAID MEDIA · AI AGENTS
            </p>
            <h1 id="hero-title" className="t-h1-home hero-in mb-5" style={{ ["--i" as string]: 1 }}>
              Grow with evidence.
              <br /> Not guesswork.
            </h1>
            <p className="t-hero hero-in mb-7 max-w-[420px] text-fg-2" style={{ ["--i" as string]: 2 }}>
              We help businesses get recommended by AI, win customers through paid media and put AI agents to work.
              Every decision rests on numbers, experiments and results.
            </p>
            <div className="hero-in" style={{ ["--i" as string]: 3 }}>
              <BookCallButton className="w-full xs:w-auto" />
            </div>
          </div>
          <div className="col-span-4 mt-8 md:col-span-6 lg:col-span-6 lg:col-start-7 lg:mt-0">
            <PracticesHeroDiagram />
          </div>
        </Container>
      </section>

      {/* Services */}
      <section id="services" aria-labelledby="practices-title" className="section scroll-mt-20 bg-bg">
        <Container>
          <div className="max-w-[640px]" data-reveal>
            <h2 id="practices-title" className="t-h2">
              Three ways we help you grow.
            </h2>
            <p className="t-body mt-4 text-fg-2">
              Choose one, or combine them. The standard is the same across all three: if we can&apos;t measure it, we
              don&apos;t claim it.
            </p>
          </div>
          <ul className="mt-12 grid gap-4 md:gap-6 lg:grid-cols-3">
            {practices.map(({ n, name, href, Icon, title, body, points }, i) => (
              <li key={name} className="card flex flex-col p-6 sm:p-7" data-reveal style={{ ["--i" as string]: i }}>
                <div className="flex items-center justify-between gap-4">
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-line bg-[#141414]"
                  >
                    <Icon size={16} strokeWidth={1.5} className="text-fg-2" />
                  </span>
                  <span className="t-label text-fg-3">
                    {n} / {name.toUpperCase()}
                  </span>
                </div>
                <h3 className="t-h3 mt-6">{title}</h3>
                <p className="t-support mt-3 text-fg-2">{body}</p>
                <ul className="mt-6 space-y-2.5 border-t border-line pt-5">
                  {points.map((p) => (
                    <li key={p} className="flex items-start gap-2.5 text-[14px] leading-[1.5] text-fg-2">
                      <Check
                        size={14}
                        strokeWidth={1.5}
                        aria-hidden="true"
                        className="mt-[4px] flex-none text-fg-muted"
                      />
                      {p}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-7">
                  <Link
                    href={href}
                    className="group inline-flex min-h-11 items-center gap-2 text-[14px] font-medium text-fg"
                  >
                    <span className="hover-underline">Explore {name}</span>
                    <ArrowRight
                      size={15}
                      strokeWidth={1.5}
                      aria-hidden="true"
                      className="transition-transform duration-200 group-hover:translate-x-0.5"
                    />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* How we work */}
      <section aria-labelledby="method-title" className="section bg-bg-2">
        <Container>
          <div className="max-w-[680px]" data-reveal>
            <h2 id="method-title" className="t-h2">
              Evidence first. Every time.
            </h2>
            <div className="t-body mt-4 space-y-4 text-fg-2">
              <p>
                We avoid guesswork. Whether it&apos;s your visibility in AI answers, your ad spend or an agent&apos;s
                workload, we start by measuring where you stand.
              </p>
              <p>Then we test, keep what works and drop what doesn&apos;t.</p>
            </div>
          </div>
          <div className="mt-10">
            <ExecutionWorkflow
              stages={stages}
              caption="Four-stage way of working with a feedback loop. 01 Measure: where you stand today, what success looks like. 02 Decide: what's worth doing and what isn't. 03 Act: the work itself, tested rather than assumed. 04 Learn: what worked and what didn't, and the next round of improvements. Learn feeds back into Measure."
            />
          </div>
        </Container>
      </section>

      {/* Credibility */}
      <section aria-labelledby="proof-title" className="section bg-bg">
        <Container className="grid-site gap-y-10">
          <div className="col-span-4 md:col-span-6 lg:col-span-5 lg:pr-6" data-reveal>
            <h2 id="proof-title" className="t-h2">
              We practice what we preach.
            </h2>
            <div className="t-body mt-5 space-y-4 text-fg-2">
              <p>
                We don&apos;t only advise on growth and AI. We build and operate our own AI-powered apps, so we deal
                with the same problems our clients do: getting found, winning customers and making AI work in
                production.
              </p>
            </div>
            <p className="mt-6">
              <Link href="/about" className="text-link text-[14px] font-medium">
                More about us
              </Link>
            </p>
          </div>
          <ul className="col-span-4 border-t border-line md:col-span-6 lg:col-span-6 lg:col-start-7">
            {facts.map((f, i) => (
              <li key={f.figure} className="border-b border-line py-6" data-reveal style={{ ["--i" as string]: i }}>
                <p className="t-stat text-fg">{f.figure}</p>
                <p className="t-support mt-2.5 text-fg-2">{f.text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <ClosingConversion
        title="Not sure where to start?"
        body="Tell us what you want to grow, fix or automate. We'll tell you which service fits, or whether you need one at all."
        audit={false}
      />
    </>
  );
}
