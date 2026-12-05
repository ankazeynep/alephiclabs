import Container from "@/components/layout/Container";
import BookCallButton from "@/components/conversion/BookCallButton";
import CtaPair from "@/components/conversion/CtaPair";
import PriceCard from "@/components/ui/PriceCard";
import FeatureStrip from "@/components/diagrams/FeatureStrip";
import PricingComparison from "@/components/sections/PricingComparison";
import FAQ from "@/components/sections/FAQ";
import { pricing } from "@/lib/pricing";
import { buildMetadata } from "@/lib/site";
import { Check } from "lucide-react";
import JsonLd from "@/components/seo/JsonLd";
import { servicesSchema } from "@/lib/schema";

export const metadata = buildMetadata("pricing");

const strategyFeatures = [
  "AI visibility and competitive analysis.",
  "Technical and content strategy.",
  "Brand and authority development.",
  "Measurement and execution planning.",
];

export default function PricingPage() {
  return (
    <>
      <section aria-labelledby="pricing-title" className="section-intro">
        <Container>
          <h1 id="pricing-title" className="t-h1 hero-in">
            Let&apos;s talk numbers.
          </h1>
          <p className="t-body hero-in mt-5 max-w-[640px] text-fg-2" style={{ ["--i" as string]: 1 }}>
            What you&apos;ll spend depends on how involved you want us to be. Here&apos;s what that looks like without
            making you sit through a sales call to find out.
          </p>
        </Container>
      </section>

      {/* Training */}
      <section aria-labelledby="p-learn" className="section-compact bg-bg">
        <Container>
          <h2 id="p-learn" className="t-h2" data-reveal>
            Learn it.
          </h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2 md:gap-6">
            {[
              { p: pricing.selfPaced, f: ["Complete 15-module curriculum.", "Recorded training.", "Self-paced learning."] },
              {
                p: pricing.privateLive,
                f: ["Complete 15-module curriculum.", "Private live sessions.", "One-on-one learning."],
              },
            ].map(({ p, f }, i) => (
              <div key={p.name} data-reveal style={{ ["--i" as string]: i }}>
                <PriceCard
                  name={p.name}
                  price={p.price}
                  note={p.note}
                  features={f}
                  footer={<BookCallButton className="max-xs:w-full" />}
                />
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Strategy */}
      <section aria-labelledby="p-guide" className="section-compact bg-bg">
        <Container>
          <h2 id="p-guide" className="t-h2" data-reveal>
            Get guidance.
          </h2>
          <div className="card mt-8 grid gap-8 p-7 md:grid-cols-2 md:gap-10" data-reveal>
            <div>
              <h3 className="t-product">{pricing.consulting.name}</h3>
              <p className="t-price mt-4">{pricing.consulting.price}</p>
            </div>
            <div>
              <ul className="space-y-2.5">
                {strategyFeatures.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-[14px] leading-[1.5] text-fg-2">
                    <Check size={14} strokeWidth={1.5} aria-hidden="true" className="mt-[4px] flex-none text-fg-muted" />
                    {f}
                  </li>
                ))}
              </ul>
              <p className="t-support mt-5 text-fg-2">
                Already have a strategy and just want a second pair of eyes on it? We can do that, too.
              </p>
              <div className="mt-6">
                <BookCallButton className="max-xs:w-full" />
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Execution */}
      <section aria-labelledby="p-execute" className="section-compact bg-bg pb-20">
        <Container>
          <h2 id="p-execute" className="t-h2" data-reveal>
            Leave it to us.
          </h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2 md:gap-6">
            <div data-reveal>
              <PriceCard name={pricing.small.name} price={pricing.small.price}>
                Ongoing GEO and AEO execution for smaller businesses.
              </PriceCard>
            </div>
            <div data-reveal style={{ ["--i" as string]: 1 }}>
              <PriceCard name={pricing.mid.name} price={pricing.mid.price}>
                A broader scope of execution for businesses with more complex markets, content and competitive
                environments.
              </PriceCard>
            </div>
          </div>
          <div className="mt-6" data-reveal>
            <FeatureStrip />
          </div>
          <p className="t-body mt-6 max-w-[680px] text-fg-2" data-reveal>
            The exact scope depends on what your business actually needs. We&apos;re not particularly interested in
            charging you for work that doesn&apos;t need doing.
          </p>
          <CtaPair className="mt-8" />
        </Container>
      </section>

      <PricingComparison />
      <FAQ />
      <JsonLd data={servicesSchema()} />
    </>
  );
}
