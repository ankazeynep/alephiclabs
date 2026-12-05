import Container from "@/components/layout/Container";
import CtaPair from "@/components/conversion/CtaPair";
import HeroRecommendationDiagram from "@/components/diagrams/HeroRecommendationDiagram";
import SearchComparisonDiagram from "@/components/diagrams/SearchComparisonDiagram";
import MarketEvidence from "@/components/sections/MarketEvidence";
import EngagementModels from "@/components/sections/EngagementModels";
import ClosingConversion from "@/components/sections/ClosingConversion";
import RevenueCalculator from "@/components/calculator/RevenueCalculator";
import { buildMetadata } from "@/lib/site";

export const metadata = buildMetadata("home");

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section aria-labelledby="hero-title" style={{ background: "var(--gradient-hero)" }}>
        <Container className="grid-site items-center pb-12 pt-12 md:pb-16 md:pt-[72px] lg:min-h-[510px]">
          <div className="col-span-4 md:col-span-6 lg:col-span-6 xl:col-span-5">
            <p className="eyebrow hero-in mb-5" style={{ ["--i" as string]: 0 }}>
              GENERATIVE &amp; ANSWER ENGINE OPTIMIZATION
            </p>
            <h1 id="hero-title" className="t-h1-home hero-in mb-5" style={{ ["--i" as string]: 1 }}>
              Be the answer.
              <br /> Not the alternative.
            </h1>
            <p className="t-hero hero-in mb-7 max-w-[400px] text-fg-2" style={{ ["--i" as string]: 2 }}>
              Your customers are asking AI who to buy from. Is it mentioning you, or are your competitors enjoying the
              free advertising?
            </p>
            <div className="hero-in" style={{ ["--i" as string]: 3 }}>
              <CtaPair />
            </div>
          </div>
          <div className="col-span-4 mt-8 md:col-span-6 lg:col-span-6 lg:col-start-7 lg:mt-0">
            <HeroRecommendationDiagram />
          </div>
        </Container>
      </section>

      {/* Calculator */}
      <section aria-labelledby="calc-title" className="section bg-bg">
        <Container>
          <div className="max-w-[640px]" data-reveal>
            <h2 id="calc-title" className="t-h2">
              How much money are we talking about?
            </h2>
            <p className="t-body mt-4 text-fg-2">
              Rather than throwing impressive numbers at you, let&apos;s work with yours.
            </p>
          </div>
          <div className="mt-10" data-reveal>
            <RevenueCalculator />
          </div>
        </Container>
      </section>

      <MarketEvidence />

      {/* GEO and AEO explanation */}
      <section aria-labelledby="explain-title" className="section bg-bg-2">
        <Container className="grid-site gap-y-10">
          <div className="col-span-4 md:col-span-6 lg:col-span-5 lg:pr-6" data-reveal>
            <h2 id="explain-title" className="t-h2">
              AI doesn&apos;t pick names out of a hat.
            </h2>
            <div className="t-body mt-5 space-y-4 text-fg-2">
              <p>
                When AI recommends a business, there&apos;s a reason certain names come up. And no, it isn&apos;t
                necessarily because those businesses are better than yours.
              </p>
              <p>GEO and AEO help make your business easier for AI systems to discover, understand and reference.</p>
            </div>
            <p className="t-body mt-5 text-fg">
              We&apos;re not teaching AI to like you. We&apos;re giving it good reasons to talk about you.
            </p>
          </div>
          <div className="col-span-4 md:col-span-6 lg:col-span-7">
            <SearchComparisonDiagram />
          </div>
        </Container>
      </section>

      <div className="container-x">
        <div className="separator" role="presentation" />
      </div>
      <EngagementModels />
      <ClosingConversion />
    </>
  );
}
