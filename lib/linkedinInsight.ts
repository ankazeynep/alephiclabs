/**
 * LinkedIn Insight Tag (LinkedIn ads). The Partner ID comes from the env variable
 * NEXT_PUBLIC_LINKEDIN_PARTNER_ID, set in the hosting settings.
 *
 * The tag has no way to withdraw consent once it is running, so it is loaded only after
 * the visitor accepts cookies, and the page reloads without it if they later decline.
 */
export const linkedinPartnerId = (process.env.NEXT_PUBLIC_LINKEDIN_PARTNER_ID || "").trim();

type Lintrk = { (action: string, data?: unknown): void; q: unknown[] };

declare global {
  interface Window {
    _linkedin_partner_id?: string;
    _linkedin_data_partner_ids?: string[];
    lintrk?: Lintrk;
  }
}

/** Call only after the visitor has accepted cookies. */
export function enableLinkedinInsight() {
  if (!linkedinPartnerId || window.lintrk) return;
  window._linkedin_partner_id = linkedinPartnerId;
  window._linkedin_data_partner_ids = [...(window._linkedin_data_partner_ids || []), linkedinPartnerId];
  // Same queueing helper as LinkedIn's own snippet.
  const lintrk = function (action: string, data?: unknown) {
    lintrk.q.push([action, data]);
  } as Lintrk;
  lintrk.q = [];
  window.lintrk = lintrk;
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://snap.licdn.com/li.lms-analytics/insight.min.js";
  document.head.appendChild(script);
}

/**
 * LinkedIn counts a page view only when its script loads, so report in-site navigation too.
 * (Unlike the Meta Pixel, which does this by itself.)
 */
export function trackLinkedinPageView() {
  window.lintrk?.("track");
}

/** Call after the "declined" choice is saved and cookies are cleared. */
export function disableLinkedinInsight() {
  if (window.lintrk) window.location.reload();
}
