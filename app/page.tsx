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
              Your customers are asking AI who to buy from. Is it recommending your business, or your
              competitors?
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
              What is AI visibility worth to your business?
            </h2>
            <p className="t-body mt-4 text-fg-2">
              Rather than relying on industry averages, estimate the opportunity using your own figures.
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
              AI recommendations are not random.
            </h2>
            <div className="t-body mt-5 space-y-4 text-fg-2">
              <p>
                When AI recommends a business, there&apos;s a reason certain names come up. It isn&apos;t
                necessarily because those businesses are better than yours.
              </p>
              <p>GEO and AEO help make your business easier for AI systems to discover, understand and reference.</p>
            </div>
            <p className="t-body mt-5 text-fg">
              Our work gives AI systems clear, credible reasons to reference your business.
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
