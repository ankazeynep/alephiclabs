/**
 * Meta Pixel (Facebook and Instagram ads). The Pixel ID comes from the env variable
 * NEXT_PUBLIC_META_PIXEL_ID, set in the hosting settings.
 *
 * The pixel has no "denied" mode that is safe to load early, so nothing is requested from
 * Meta until the visitor accepts cookies. Meta's script reports page views on in-site
 * navigation by itself; do not send PageView again on route changes.
 */
import type { AnalyticsEvent } from "./analytics";

export const metaPixelId = (process.env.NEXT_PUBLIC_META_PIXEL_ID || "").trim();

type Fbq = {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[];
  push: Fbq;
  loaded: boolean;
  version: string;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

/** How the site's events are named in Meta. A button click is not a booking, so it is "Contact", not "Schedule". */
export const metaEvents: Record<AnalyticsEvent, { method: "track" | "trackCustom"; name: string }> = {
  generate_lead: { method: "track", name: "Lead" },
  book_call_click: { method: "track", name: "Contact" },
  geo_audit_request_click: { method: "trackCustom", name: "GeoAuditRequestClick" },
};

let active = false;

/** Call only after the visitor has accepted cookies. */
export function enableMetaPixel() {
  if (!metaPixelId || active) return;
  active = true;
  if (window.fbq) {
    window.fbq("consent", "grant");
    return;
  }
  // Same queueing helper as Meta's own snippet.
  const fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  } as Fbq;
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.queue = [];
  window.fbq = fbq;
  window._fbq = window._fbq || fbq;
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(script);
  fbq("init", metaPixelId);
  fbq("track", "PageView");
}

export function disableMetaPixel() {
  active = false;
  window.fbq?.("consent", "revoke");
}

export function trackMeta(event: AnalyticsEvent, params: Record<string, string>) {
  if (!active) return;
  const { method, name } = metaEvents[event];
  window.fbq?.(method, name, params);
}
