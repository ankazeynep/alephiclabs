import { pricing } from "./pricing";
import { absoluteUrl, people, siteConfig, siteUrl } from "./site";

export function organizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.name,
    ...(siteUrl ? { url: siteUrl } : {}),
    description:
      "A boutique marketing agency and app studio providing GEO and AEO training, strategy consulting and end-to-end execution.",
    founder: {
      "@type": "Person",
      name: people.alperen.name,
      jobTitle: "Founder",
      alumniOf: { "@type": "CollegeOrUniversity", name: "University of Rochester" },
      sameAs: [people.alperen.linkedin],
    },
    address: { "@type": "PostalAddress", addressLocality: "San Francisco", addressRegion: "CA", addressCountry: "US" },
    knowsAbout: [
      "Generative Engine Optimization",
      "Answer Engine Optimization",
      "Search Engine Optimization",
      "Paid media and digital advertising",
      "Mobile app development",
      "Agentic AI infrastructure",
      "AI model training",
    ],
  };
}

const provider = () => ({
  "@type": "Organization",
  name: siteConfig.name,
  ...(siteUrl ? { url: siteUrl } : {}),
});

export function servicesSchema({ offers = true }: { offers?: boolean } = {}) {
  const url = absoluteUrl("/geo-aeo");
  const withOffers = (o: object) => (offers ? { offers: o } : {});
  const monthly = (name: string, price: Record<string, number>) => ({
    "@type": "Offer",
    name,
    priceSpecification: { "@type": "UnitPriceSpecification", ...price, priceCurrency: "USD", unitText: "month" },
  });
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: "GEO & AEO training",
        serviceType: "Generative and answer engine optimization training",
        provider: provider(),
        ...(url ? { url: `${url}#teaching` } : {}),
        ...withOffers([
          { "@type": "Offer", name: pricing.selfPaced.name, price: pricing.selfPaced.amount, priceCurrency: "USD" },
          { "@type": "Offer", name: pricing.privateLive.name, price: pricing.privateLive.amount, priceCurrency: "USD" },
        ]),
      },
      {
        "@type": "Service",
        name: pricing.consulting.name,
        serviceType: "GEO and AEO consulting",
        provider: provider(),
        ...(url ? { url: `${url}#strategy` } : {}),
        ...withOffers({
          "@type": "Offer",
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            price: pricing.consulting.amount,
            priceCurrency: "USD",
            unitText: "hour",
          },
        }),
      },
      {
        "@type": "Service",
        name: "End-to-end GEO & AEO execution",
        serviceType: "Ongoing generative and answer engine optimization",
        provider: provider(),
        ...(url ? { url: `${url}#execution` } : {}),
        ...withOffers([
          monthly(pricing.small.name, { price: pricing.small.amount }),
          monthly(pricing.mid.name, { minPrice: pricing.mid.amount }),
        ]),
      },
    ],
  };
}

export function faqSchema(items: { question: string; answer: string[] }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((q) => ({
      "@type": "Question",
      name: q.question,
      acceptedAnswer: { "@type": "Answer", text: q.answer.join("\n\n") },
    })),
  };
}

/** A single Service entry for a page without published pricing. */
export function serviceSchema({ name, serviceType, path, description }: { name: string; serviceType: string; path: string; description: string }) {
  const url = absoluteUrl(path);
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name,
    serviceType,
    description,
    provider: provider(),
    ...(url ? { url } : {}),
  };
}
