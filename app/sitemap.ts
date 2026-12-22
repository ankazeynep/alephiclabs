import type { MetadataRoute } from "next";
export const dynamic = "force-static";
import { navItems, siteUrl } from "@/lib/site";

/** Emits absolute URLs once NEXT_PUBLIC_SITE_URL is configured. */
export default function sitemap(): MetadataRoute.Sitemap {
  if (!siteUrl) return [];
  return [...navItems, { href: "/privacy" }].map((item) => ({
    url: `${siteUrl}${item.href === "/" ? "" : item.href}`,
    changeFrequency: "monthly",
    priority: item.href === "/" ? 1 : item.href === "/privacy" ? 0.3 : 0.8,
  }));
}
