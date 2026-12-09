/**
 * Central conversion configuration.
 *
 * Paste the real destinations here once they exist:
 * - bookCallUrl / geoAuditUrl: where the CTA buttons should send visitors
 *   (an external booking page, or leave empty to use the contact page).
 * - bookCallEmbedUrl: an embeddable form URL shown on /contact underneath the
 *   matching panel (rendered in a responsive iframe).
 * - geoAuditEmbedUrl: the Notion form's official embed URL. When set, every
 *   "Request a Free GEO Audit" button opens it in a modal (GeoAuditModal).
 */
export const conversionConfig = {
  bookCallUrl: "https://calendly.com/umay-alephic/60min",
  geoAuditUrl: "https://rigorous-pair-a1c.notion.site/42fc6ec935b780b28657c6526440b764?pvs=105",
  bookCallEmbedUrl: "",
  geoAuditEmbedUrl: "https://rigorous-pair-a1c.notion.site/ebd/42fc6ec935b780b28657c6526440b764",
};

/** Minimum height for a real embedded form, in px. */
export const formEmbedMinHeight = 600;

export const ctaLabels = {
  bookCall: "Book a Free Call",
  geoAudit: "Request a Free GEO Audit",
} as const;

export type Intent = "call" | "audit";

export const fallbackHrefs: Record<Intent, string> = {
  call: "/contact?intent=call",
  audit: "/contact?intent=audit",
};

export function ctaHref(intent: Intent): string {
  const configured =
    intent === "call" ? conversionConfig.bookCallUrl : conversionConfig.geoAuditUrl;
  return configured.trim() || fallbackHrefs[intent];
}

export function embedUrl(intent: Intent): string {
  return (
    intent === "call" ? conversionConfig.bookCallEmbedUrl : conversionConfig.geoAuditEmbedUrl
  ).trim();
}

export function isExternal(href: string): boolean {
  return /^https?:\/\//i.test(href);
}
