import Container from "@/components/layout/Container";
import BookCallButton from "@/components/conversion/BookCallButton";
import CtaPair from "@/components/conversion/CtaPair";
import Accordion from "@/components/ui/Accordion";
import LearningRoadmap from "@/components/diagrams/LearningRoadmap";
import ConsultingExpertiseDiagram from "@/components/diagrams/ConsultingExpertiseDiagram";
import ExecutionWorkflow from "@/components/diagrams/ExecutionWorkflow";
import ServiceComparison from "@/components/sections/ServiceComparison";
import JsonLd from "@/components/seo/JsonLd";
import { servicesSchema } from "@/lib/schema";
import { executionIncluded } from "@/lib/services";
import PriceCard from "@/components/ui/PriceCard";
import FeatureStrip from "@/components/diagrams/FeatureStrip";
import PricingComparison from "@/components/sections/PricingComparison";
import FAQ from "@/components/sections/FAQ";
import { pricing } from "@/lib/pricing";
import { Check } from "lucide-react";
import { buildMetadata } from "@/lib/site";

export const metadata = buildMetadata("geo-aeo");

const formats = [
  {
    name: "Self-paced video training",
    body: "Learn on your own schedule, work through the material at your own pace and build your own GEO capabilities.",
  },
  {
    name: "Private live training",
    body: "Work through the material with us, one-on-one. Bring your questions, your business and the things you actually want to figure out.",
  },
];

const strategyFeatures = [
  "AI visibility and competitive analysis.",
  "Technical and content strategy.",
  "Brand and authority development.",
  "Measurement and execution planning.",
];

const jumpLinks = [
  { href: "#teaching", label: "Teaching" },
  { href: "#strategy", label: "Strategy" },
  { href: "#execution", label: "End-to-end execution" },
  { href: "#pricing", label: "Pricing" },
];

export default function GeoAeoPage() {
  return (
    <>
      <section aria-labelledby="services-title" className="section-intro">
        <Container>
          <p className="eyebrow hero-in mb-5">GENERATIVE &amp; ANSWER ENGINE OPTIMIZATION</p>
          <h1 id="services-title" className="t-h1 hero-in max-w-[760px]">
            Learn it. Get guidance. Leave it to us.
          </h1>
          <p className="t-body hero-in mt-5 max-w-[640px] text-fg-2" style={{ ["--i" as string]: 1 }}>
            Not everyone needs an agency. Some businesses need the knowledge, some need expert guidance, and some would
            prefer to hand the work over entirely.
          </p>
          <nav aria-label="Services on this page" className="hero-in mt-8" style={{ ["--i" as string]: 2 }}>
            <ul className="flex flex-wrap border-y border-line">
              {jumpLinks.map((l, i) => (
                <li key={l.href} className={i > 0 ? "border-l border-line" : ""}>
                  <a
                    href={l.href}
                    className={`hover-underline inline-flex min-h-11 items-center text-[13px] font-medium text-fg-2 hover:text-fg ${
                      i === 0 ? "pr-5" : "px-5"
                    }`}
                  >
                    <span className="t-label mr-2 text-fg-3">0{i + 1}</span>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </Container>
      </section>

      {/* Teaching */}
      <section id="teaching" aria-labelledby="teaching-title" className="section scroll-mt-20 bg-bg">
        <Container>
          <div className="max-w-[640px]" data-reveal>
            <h2 id="teaching-title" className="t-h2">
              Learn it.
            </h2>
            <div className="t-body mt-4 space-y-4 text-fg-2">
              <p>Prefer to build GEO capabilities in-house? We can teach you how.</p>
              <p>
                Whether you&apos;re a business owner, a marketing professional or an agency looking to add GEO to your
                own services, we&apos;ll teach you what you need to know to get started and keep going on your own.
              </p>
            </div>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-2 md:gap-6">
            {formats.map((f, i) => (
              <div key={f.name} className="card flex flex-col p-7" data-reveal style={{ ["--i" as string]: i }}>
                <h3 className="t-h3">{f.name}</h3>
                <p className="t-support mt-3 text-fg-2">{f.body}</p>
                <div className="mt-auto pt-6">
                  <BookCallButton className="max-xs:w-full" />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-16" data-reveal>
            <h3 className="t-h3">What you&apos;ll actually learn.</h3>
            <div className="mt-6">
              <LearningRoadmap />
            </div>
          </div>
        </Container>
      </section>

      {/* Strategy */}
      <div className="container-x">
        <div className="separator" role="presentation" />
      </div>
      <section id="strategy" aria-labelledby="strategy-title" className="section scroll-mt-20 bg-bg">
        <Container className="grid-site items-center gap-y-10">
          <div className="col-span-4 md:col-span-6 lg:col-span-5" data-reveal>
            <h2 id="strategy-title" className="t-h2">
              Get guidance.
            </h2>
            <p className="t-hero mt-4 text-fg">You have the team. We help you direct its efforts.</p>
            <div className="t-body mt-4 space-y-4 text-fg-2">
              <p>
                If you&apos;ve already got the team to do the work, we&apos;ll help you figure out what needs fixing,
                what deserves your attention and what isn&apos;t worth touching.
              </p>
              <p>You do the work. We help you make sure it&apos;s the right work.</p>
            </div>
            <div className="mt-7">
              <BookCallButton className="max-xs:w-full" />
            </div>
          </div>
          <div className="col-span-4 md:col-span-6 lg:col-span-7" data-reveal>
            <ConsultingExpertiseDiagram />
          </div>
        </Container>
      </section>

      {/* Execution */}
      <section id="execution" aria-labelledby="execution-title" className="section scroll-mt-20 bg-bg-2">
        <Container>
          <div className="max-w-[680px]" data-reveal>
            <h2 id="execution-title" className="t-h2">
              Leave it to us.
            </h2>
            <div className="t-body mt-4 space-y-4 text-fg-2">
              <p>
                You&apos;ve got a business to run. From figuring out where you stand to implementing your strategy and
                measuring what works, we&apos;ll manage GEO for you.
              </p>
              <p>When we say end-to-end, we mean it. We don&apos;t stop at recommendations. We implement them.</p>
            </div>
          </div>
          <div className="mt-10">
            <ExecutionWorkflow />
          </div>

          <div className="mt-16 grid-site gap-y-8">
            <h3 className="t-h3 col-span-4 md:col-span-6 lg:col-span-4" data-reveal>
              What&apos;s included?
            </h3>
            <div className="col-span-4 md:col-span-6 lg:col-span-8" data-reveal>
              <Accordion
                headingLevel={4}
                items={executionIncluded.map((x, i) => ({
                  id: `inc-${i}`,
                  title: x.title,
                  content: <p>{x.body}</p>,
                }))}
              />
              <p className="t-body mt-8 max-w-[640px] text-fg-2">
                No two businesses need exactly the same work. We&apos;d rather build a strategy around yours than work
                through a generic monthly checklist.
              </p>
              <CtaPair className="mt-8" />
            </div>
          </div>
        </Container>
      </section>

      <ServiceComparison />

      {/* Pricing */}
      <div className="container-x">
        <div className="separator" role="presentation" />
      </div>
      <section id="pricing" aria-labelledby="pricing-title" className="section scroll-mt-20 bg-bg">
        <Container>
          <div className="max-w-[640px]" data-reveal>
            <h2 id="pricing-title" className="t-h2">
              Pricing.
            </h2>
            <p className="t-body mt-4 text-fg-2">
              What you&apos;ll spend depends on how involved you want us to be. Here&apos;s what that looks like without
              making you sit through a sales call to find out.
            </p>
          </div>
          {/* Training */}
          <div role="group" aria-labelledby="p-learn" className="mt-12">
            <h3 id="p-learn" className="t-h3" data-reveal>
              Learn it.
            </h3>
            <div className="mt-8 grid gap-4 md:grid-cols-2 md:gap-6">
              {[
                {
                  p: pricing.selfPaced,
                  f: ["Complete 15-module curriculum.", "Recorded training.", "Self-paced learning."],
                },
                {
                  p: pricing.privateLive,
                  f: ["Complete 15-module curriculum.", "Private live sessions.", "One-on-one learning."],
                },
              ].map(({ p, f }, i) => (
                <div key={p.name} data-reveal style={{ ["--i" as string]: i }}>
                  <PriceCard headingLevel="h4"
                    name={p.name}
                    price={p.price}
                    note={p.note}
                    features={f}
                    footer={<BookCallButton className="max-xs:w-full" />}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Strategy */}
          <div role="group" aria-labelledby="p-guide" className="mt-14">
            <h3 id="p-guide" className="t-h3" data-reveal>
              Get guidance.
            </h3>
            <div className="card mt-8 grid gap-8 p-7 md:grid-cols-2 md:gap-10" data-reveal>
              <div>
                <h4 className="t-product">{pricing.consulting.name}</h4>
                <p className="t-price mt-4">{pricing.consulting.price}</p>
              </div>
              <div>
                <ul className="space-y-2.5">
                  {strategyFeatures.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-[14px] leading-[1.5] text-fg-2">
                      <Check
                        size={14}
                        strokeWidth={1.5}
                        aria-hidden="true"
                        className="mt-[4px] flex-none text-fg-muted"
                      />
                      {f}
                    </li>
                  ))}
                </ul>
                <p className="t-support mt-5 text-fg-2">Already have a strategy? We can also review it for you.</p>
                <div className="mt-6">
                  <BookCallButton className="max-xs:w-full" />
                </div>
              </div>
            </div>
          </div>

          {/* Execution */}
          <div role="group" aria-labelledby="p-execute" className="mt-14">
            <h3 id="p-execute" className="t-h3" data-reveal>
              Leave it to us.
            </h3>
            <div className="mt-8 grid gap-4 md:grid-cols-2 md:gap-6">
              <div data-reveal>
                <PriceCard headingLevel="h4" name={pricing.small.name} price={pricing.small.price}>
                  Ongoing GEO and AEO execution for smaller businesses.
                </PriceCard>
              </div>
              <div data-reveal style={{ ["--i" as string]: 1 }}>
                <PriceCard headingLevel="h4" name={pricing.mid.name} price={pricing.mid.price}>
                  A broader scope of execution for businesses with more complex markets, content and competitive
                  environments.
                </PriceCard>
              </div>
            </div>
            <div className="mt-6" data-reveal>
              <FeatureStrip />
            </div>
            <p className="t-body mt-6 max-w-[680px] text-fg-2" data-reveal>
              The exact scope depends on what your business actually needs. We only charge for work your business needs.
            </p>
            <CtaPair className="mt-8" />
          </div>
        </Container>
      </section>

      <PricingComparison />
      <FAQ />
      <JsonLd data={servicesSchema()} />
    </>
  );
}
