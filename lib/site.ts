import type { Metadata } from "next";

/** Production origin, e.g. https://example.com. Set NEXT_PUBLIC_SITE_URL once known. */
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");

export const siteConfig = {
  name: "Alephic Labs",
  tagline: "GEO & AEO. Grounded in evidence.",
  description:
    "GEO and AEO training, strategy consulting and end-to-end execution. Make your business easier for AI systems to discover, understand and reference.",
};

export const navItems = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/services", label: "Services" },
  { href: "/pricing", label: "Pricing" },
  { href: "/contact", label: "Contact" },
] as const;

export const people = {
  alperen: {
    name: "Alperen Şirin",
    role: "Founder",
    linkedin: "https://www.linkedin.com/in/alperen-sirin-10794197/",
  },
  umay: {
    name: "Umay Zeynep Polat",
    role: "Product Growth Manager",
    linkedin: "https://www.linkedin.com/in/umayzpolat",
  },
} as const;

type PageKey = "home" | "about" | "services" | "pricing" | "contact";

export const pageMeta: Record<PageKey, { path: string; title: string; description: string }> = {
  home: {
    path: "/",
    title: "GEO & AEO Services | Alephic Labs",
    description: siteConfig.description,
  },
  about: {
    path: "/about",
    title: "About Us | Alephic Labs",
    description:
      "Meet Alephic Labs, a boutique marketing agency and app studio grounded in technology, mathematics, evidence and experimentation.",
  },
  services: {
    path: "/services",
    title: "GEO & AEO Training, Strategy and Execution | Alephic Labs",
    description:
      "Learn GEO yourself, work with an experienced strategy consultant or choose end-to-end generative and answer engine optimization services.",
  },
  pricing: {
    path: "/pricing",
    title: "GEO & AEO Pricing | Alephic Labs",
    description:
      "Transparent pricing for GEO and AEO training, hourly consulting and monthly end-to-end execution services.",
  },
  contact: {
    path: "/contact",
    title: "Book a Call or Request a GEO Audit | Alephic Labs",
    description:
      "Speak directly with Alephic Labs about GEO and AEO training, consulting, execution or a free AI visibility audit.",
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
