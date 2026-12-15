import { Briefcase, Clapperboard, Monitor, Search, Smartphone, Users } from "lucide-react";
import Container from "@/components/layout/Container";
import BookCallButton from "@/components/conversion/BookCallButton";
import Accordion from "@/components/ui/Accordion";
import PaidMediaHeroDiagram from "@/components/diagrams/PaidMediaHeroDiagram";
import ExecutionWorkflow from "@/components/diagrams/ExecutionWorkflow";
import AttributionGapChart from "@/components/charts/AttributionGapChart";
import BudgetShiftChart from "@/components/charts/BudgetShiftChart";
import TileGrid, { type Tile } from "@/components/sections/TileGrid";
import ClosingConversion from "@/components/sections/ClosingConversion";
import JsonLd from "@/components/seo/JsonLd";
import { serviceSchema } from "@/lib/schema";
import { buildMetadata, pageMeta } from "@/lib/site";

export const metadata = buildMetadata("paid-media");

const platforms: Tile[] = [
  {
    title: "Google Ads",
    Icon: Search,
    body: "Search, Shopping, Performance Max and YouTube. Reach people at the moment they look for what you sell.",
  },
  {
    title: "Meta Ads",
    Icon: Users,
    body: "Facebook and Instagram. Build demand with creative-led campaigns and well-defined audiences.",
  },
  {
    title: "LinkedIn Ads",
    Icon: Briefcase,
    body: "Reach decision-makers by job title, industry and company size. The natural fit for B2B.",
  },
  {
    title: "Microsoft Advertising",
    Icon: Monitor,
    body: "Search and audience ads across Bing and the Microsoft network, including targeting by company and job function.",
  },
  {
    title: "TikTok Ads",
    Icon: Clapperboard,
    body: "Short-form video for reaching new audiences and building attention quickly.",
  },
  {
    title: "Apple Ads",
    Icon: Smartphone,
    body: "Put your app at the top of App Store search results, where people go looking for an app like yours.",
  },
];

const stages = [
  { n: "01", name: "Measure", work: ["Conversion tracking audit", "Analytics and consent setup"] },
  { n: "02", name: "Plan", work: ["Audience and channel strategy", "Budget and targets"] },
  { n: "03", name: "Launch", work: ["Campaign build", "Ad copy and creative"] },
  { n: "04", name: "Optimize", work: ["Creative and audience testing", "Budget reallocation"] },
];

const included = [
  {
    title: "Tracking and measurement",
    body: "We audit and fix conversion tracking, set up analytics and platform conversion events, and make sure consent rules are respected.",
  },
  {
    title: "Strategy and media plan",
    body: "Which platforms, which audiences, how much budget and what a good result looks like, agreed before anything goes live.",
  },
  {
    title: "Campaign build and management",
    body: "Account structure, targeting, bidding and day-to-day management across every platform we run for you.",
  },
  {
    title: "Ad copy and creative direction",
    body: "Ad copy written for each platform, plus creative direction and a steady supply of variations to test.",
  },
  {
    title: "Testing",
    body: "Structured experiments on creative, audiences, landing pages and bidding, so decisions rest on evidence rather than opinion.",
  },
  {
    title: "Reporting and reviews",
    body: "Clear reports on spend, leads, sales and cost per customer, and regular reviews to agree on what we change next.",
  },
];

export default function PaidMediaPage() {
  return (
    <>
      {/* Hero */}
      <section aria-labelledby="pm-hero-title" style={{ background: "var(--gradient-hero)" }}>
        <Container className="grid-site items-center pb-12 pt-12 md:pb-16 md:pt-[72px] lg:min-h-[510px]">
          <div className="col-span-4 md:col-span-6 lg:col-span-6 xl:col-span-5">
            <p className="eyebrow hero-in mb-5" style={{ ["--i" as string]: 0 }}>
              PAID MEDIA
            </p>
            <h1 id="pm-hero-title" className="t-h1-home hero-in mb-5" style={{ ["--i" as string]: 1 }}>
              Pay for customers.
              <br /> Not for clicks.
            </h1>
            <p className="t-hero hero-in mb-7 max-w-[420px] text-fg-2" style={{ ["--i" as string]: 2 }}>
              We plan, run and manage your advertising on Google, Meta, LinkedIn and the other platforms your
              customers use. Every campaign is judged by what it brings into your business.
            </p>
            <div className="hero-in" style={{ ["--i" as string]: 3 }}>
              <BookCallButton className="w-full xs:w-auto" />
            </div>
          </div>
          <div className="col-span-4 mt-8 md:col-span-6 lg:col-span-6 lg:col-start-7 lg:mt-0">
            <PaidMediaHeroDiagram />
          </div>
        </Container>
      </section>

      {/* The problem */}
      <section aria-labelledby="pm-problem-title" className="section bg-bg">
        <Container className="grid-site items-center gap-y-10">
          <div className="col-span-4 md:col-span-6 lg:col-span-5 lg:pr-6" data-reveal>
            <h2 id="pm-problem-title" className="t-h2">
              Most ad accounts run on autopilot.
            </h2>
            <div className="t-body mt-5 space-y-4 text-fg-2">
              <p>
                Ad platforms make it easy to start spending and hard to tell what that spend is achieving. Their
                default settings and automated recommendations are designed to keep you spending. They are not
                designed around your margins.
              </p>
              <p>
                Each platform also grades its own work. Add up what Google, Meta and LinkedIn each report, and you can
                end up crediting more sales than you actually made.
              </p>
            </div>
            <p className="t-body mt-5 text-fg">We judge campaigns by your numbers, not theirs.</p>
          </div>
          <div className="col-span-4 md:col-span-6 lg:col-span-7" data-reveal>
            <AttributionGapChart />
          </div>
        </Container>
      </section>

      {/* Platforms */}
      <section aria-labelledby="pm-platforms-title" className="section bg-bg-2">
        <Container>
          <div className="max-w-[640px]" data-reveal>
            <h2 id="pm-platforms-title" className="t-h2">
              Where your customers actually are.
            </h2>
            <p className="t-body mt-4 text-fg-2">
              We choose platforms based on who your buyers are and how they decide, not on which platform is in
              fashion. Most businesses need two or three, done well.
            </p>
          </div>
          <TileGrid items={platforms} className="mt-10" />
          <p className="t-support mt-6 text-fg-muted" data-reveal>
            We also run campaigns on Reddit, Pinterest, X and Amazon Ads when your audience is there.
          </p>
        </Container>
      </section>

      {/* How we work */}
      <section aria-labelledby="pm-process-title" className="section bg-bg">
        <Container>
          <div className="max-w-[680px]" data-reveal>
            <h2 id="pm-process-title" className="t-h2">
              Measure first. Then spend.
            </h2>
            <div className="t-body mt-4 space-y-4 text-fg-2">
              <p>
                Before we spend a dollar of your budget, we make sure every lead and sale is tracked properly. Without
                that, there&apos;s no way to tell what&apos;s working.
              </p>
              <p>After launch, we keep testing creative, audiences and bids, and move budget toward what performs.</p>
            </div>
          </div>
          <div className="mt-10">
            <ExecutionWorkflow
              stages={stages}
              caption="Four-stage paid media workflow with a feedback loop. 01 Measure: conversion tracking audit, analytics and consent setup. 02 Plan: audience and channel strategy, budget and targets. 03 Launch: campaign build, ad copy and creative. 04 Optimize: creative and audience testing, budget reallocation. Optimize feeds back into Measure."
            />
          </div>
        </Container>
      </section>

      {/* Budget follows results */}
      <section aria-labelledby="pm-budget-title" className="section bg-bg-2">
        <Container className="grid-site items-center gap-y-10">
          <div className="col-span-4 md:col-span-6 lg:col-span-5 lg:pr-6" data-reveal>
            <h2 id="pm-budget-title" className="t-h2">
              Budget follows results.
            </h2>
            <div className="t-body mt-5 space-y-4 text-fg-2">
              <p>
                A budget split decided at the start rarely survives contact with real data. We review performance
                every week and move spend toward the channels, campaigns and audiences that bring in customers at the
                lowest cost.
              </p>
              <p>Results can improve without your total budget growing.</p>
            </div>
          </div>
          <div className="col-span-4 md:col-span-6 lg:col-span-7" data-reveal>
            <BudgetShiftChart />
          </div>
        </Container>
      </section>

      {/* What's included */}
      <section aria-labelledby="pm-included-title" className="section bg-bg">
        <Container className="grid-site gap-y-8">
          <h2 id="pm-included-title" className="t-h2 col-span-4 md:col-span-6 lg:col-span-4 lg:pr-6" data-reveal>
            What&apos;s included?
          </h2>
          <div className="col-span-4 md:col-span-6 lg:col-span-8" data-reveal>
            <Accordion
              items={included.map((x, i) => ({ id: `pm-inc-${i}`, title: x.title, content: <p>{x.body}</p> }))}
            />
            <p className="t-body mt-8 max-w-[640px] text-fg-2">
              No two ad accounts need exactly the same work. Pricing depends on your platforms, budget and goals, so
              we scope it with you on a free call.
            </p>
            <div className="mt-8">
              <BookCallButton className="w-full xs:w-auto" />
            </div>
          </div>
        </Container>
      </section>

      <ClosingConversion
        title="Let's look at your numbers."
        body="Tell us what you're spending and what it's bringing in. We'll tell you what we'd change."
        audit={false}
      />
      <JsonLd
        data={serviceSchema({
          name: "Paid media management",
          serviceType: "Paid advertising management",
          path: "/paid-media",
          description: pageMeta["paid-media"].description,
        })}
      />
    </>
  );
}
