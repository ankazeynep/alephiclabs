import type { Metadata } from "next";

/** Production origin, e.g. https://example.com. Set NEXT_PUBLIC_SITE_URL once known. */
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");

export const siteConfig = {
  name: "Alephic AI",
  tagline: "GEO & AEO, paid media and AI agents. Grounded in evidence.",
  description:
    "Alephic AI helps businesses get recommended by AI, win customers through paid media and put custom AI agents to work, with every decision grounded in evidence.",
};

/** Where privacy requests are sent. If emptied, the Privacy Policy shows a visible placeholder. */
export const privacyEmail = "umay@alephiclabs.ai";

export const navItems = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/geo-aeo", label: "GEO & AEO" },
  { href: "/paid-media", label: "Paid Media" },
  { href: "/ai-agents", label: "AI Agents" },
  { href: "/contact", label: "Contact" },
] as const;

type Person = {
  name: string;
  role: string;
  linkedin: string;
  /** Square image in public/, shown as a circle. */
  photo?: string;
};

export const people: Record<"alperen" | "umay", Person> = {
  alperen: {
    name: "Alperen Şirin",
    role: "Founder",
    linkedin: "https://www.linkedin.com/in/alperen-sirin-10794197/",
  },
  umay: {
    name: "Umay Zeynep Polat",
    role: "Product Growth Manager",
    linkedin: "https://www.linkedin.com/in/umayzpolat",
    photo: "/team/umay-zeynep-polat.webp",
  },
};

export type PageKey = "home" | "about" | "geo-aeo" | "paid-media" | "ai-agents" | "contact" | "privacy";

export const pageMeta: Record<PageKey, { path: string; title: string; description: string }> = {
  home: {
    path: "/",
    title: "Alephic AI | GEO & AEO, Paid Media and AI Agents",
    description: siteConfig.description,
  },
  about: {
    path: "/about",
    title: "About Us | Alephic AI",
    description:
      "Meet Alephic AI, a boutique marketing agency and app studio grounded in technology, mathematics, evidence and experimentation.",
  },
  "geo-aeo": {
    path: "/geo-aeo",
    title: "GEO & AEO Services: Training, Strategy, Execution and Pricing | Alephic AI",
    description:
      "GEO and AEO training, strategy consulting and end-to-end execution with transparent pricing. Make your business easier for AI systems to discover, understand and reference.",
  },
  "paid-media": {
    path: "/paid-media",
    title: "Paid Media Management: Google, Meta and LinkedIn Ads | Alephic AI",
    description:
      "Paid media planned, launched and managed across Google Ads, Meta Ads, LinkedIn Ads and more, with proper measurement and budget that follows results.",
  },
  "ai-agents": {
    path: "/ai-agents",
    title: "Custom AI Agents for Your Business | Alephic AI",
    description:
      "We design, build and run custom AI agents that take on real work inside the tools your business already uses, with guardrails and human approval built in.",
  },
  contact: {
    path: "/contact",
    title: "Contact Alephic AI | Book a Free Call",
    description:
      "Speak directly with Alephic AI about GEO and AEO, paid media or AI agents. Book a free call or request a free GEO audit.",
  },
  privacy: {
    path: "/privacy",
    title: "Privacy Policy | Alephic AI",
    description: "What Alephic AI collects through this website, why, who receives it and the choices you have.",
  },
};

export function buildMetadata(key: PageKey): Metadata {
  const { path, title, description } = pageMeta[key];
  return {
    title: { absolute: title },
    description,
    ...(siteUrl ? { alternates: { canonical: path } } : {}),
    openGraph: {
      type: "website",
      siteName: siteConfig.name,
      title,
      description,
      url: path,
      locale: "en_US",
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export function absoluteUrl(path: string): string | undefined {
  return siteUrl ? `${siteUrl}${path}` : undefined;
}
