import { trackMeta } from "./metaPixel";

/**
 * Analytics events (GA4). The Measurement ID comes from the env variable
 * NEXT_PUBLIC_GA_MEASUREMENT_ID (e.g. G-AB12CD34EF), set in the hosting settings.
 * Without it the site loads no analytics script; events still queue in
 * window.dataLayer, which is harmless.
 *
 * Events:
 * - book_call_click          any "Book a Free Call" button
 * - geo_audit_request_click  any "Request a Free GEO Audit" button (opens the form)
 * - generate_lead            the GEO audit form was submitted and saved
 * The same events go to the Meta Pixel once cookies are accepted (names in lib/metaPixel.ts).
 * Button events carry `button_location` (e.g. navigation, hero, pricing-title → pricing).
 */
export const gaMeasurementId = (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "").trim();

export type AnalyticsEvent = "book_call_click" | "geo_audit_request_click" | "generate_lead";

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

export function track(event: AnalyticsEvent, params: Record<string, string> = {}) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  // gtag.js reads the arguments object of each call, so mirror the standard gtag() helper.
  const gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  } as (...args: unknown[]) => void;
  gtag("event", event, params);
  trackMeta(event, params);
}

/** Where on the page a button sits: navigation, footer, or the section it belongs to. */
export function buttonLocation(el: Element): string {
  if (el.closest("header")) return "navigation";
  if (el.closest("footer")) return "footer";
  const section = el.closest("section");
  const label = section?.getAttribute("aria-labelledby") || section?.id || "";
  return label.replace(/-title$/, "") || "page";
}
