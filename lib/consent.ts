/**
 * Cookie consent (Google Consent Mode v2).
 *
 * - Analytics and advertising storage start as "denied" for every visitor.
 * - The banner asks once; the answer is kept in localStorage.
 * - "Accept" grants analytics and ads storage; "Decline" keeps them denied and
 *   removes Google, Meta and LinkedIn cookies that were set before.
 * - The Meta Pixel and LinkedIn Insight Tag are not loaded at all until the visitor accepts
 *   (lib/metaPixel.ts, lib/linkedinInsight.ts).
 * - The footer's "Cookie settings" link reopens the banner.
 *
 * The banner only appears when a tracking tag is configured (GA4, Meta Pixel or LinkedIn Partner ID),
 * so the site never asks about cookies it does not set.
 */
import { gaMeasurementId } from "./analytics";
import { linkedinPartnerId } from "./linkedinInsight";
import { metaPixelId } from "./metaPixel";

export type ConsentChoice = "granted" | "denied";

export const CONSENT_KEY = "alephic-cookie-consent";
export const OPEN_CONSENT_EVENT = "alephic:open-cookie-settings";
export const CONSENT_CHANGED_EVENT = "alephic:consent-changed";

/** True when the site loads a tag that needs consent. The preview shows the banner for review. */
export const consentRequired = Boolean(gaMeasurementId || metaPixelId || linkedinPartnerId) || process.env.NEXT_PUBLIC_PREVIEW_HOST === "1";

const CONSENT_TYPES = ["analytics_storage", "ad_storage", "ad_user_data", "ad_personalization"] as const;

export function consentState(choice: ConsentChoice): Record<(typeof CONSENT_TYPES)[number], ConsentChoice> {
  return Object.fromEntries(CONSENT_TYPES.map((t) => [t, choice])) as Record<
    (typeof CONSENT_TYPES)[number],
    ConsentChoice
  >;
}

/**
 * Inline script for <head>: sets the "denied" default before any Google tag
 * runs, then restores a saved "granted" answer so returning visitors are not asked again.
 */
export function consentDefaultsScript(): string {
  const denied = JSON.stringify({ ...consentState("denied"), wait_for_update: 500 });
  const granted = JSON.stringify(consentState("granted"));
  return (
    "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}" +
    `gtag('consent','default',${denied});gtag('set','ads_data_redaction',true);` +
    `try{if(localStorage.getItem('${CONSENT_KEY}')==='granted')gtag('consent','update',${granted});}catch(e){}`
  );
}

export function readConsent(): ConsentChoice | null {
  try {
    const v = window.localStorage.getItem(CONSENT_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

export function saveConsent(choice: ConsentChoice) {
  try {
    window.localStorage.setItem(CONSENT_KEY, choice);
  } catch {
    /* storage unavailable: the choice applies to this visit only */
  }
  window.dataLayer = window.dataLayer || [];
  const gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  } as (...args: unknown[]) => void;
  gtag("consent", "update", consentState(choice));
  if (choice === "denied") clearTrackingCookies();
  window.dispatchEvent(new CustomEvent(CONSENT_CHANGED_EVENT, { detail: choice }));
}

/** Removes the cookies and browser storage that Google, Meta and LinkedIn tags set on this domain. */
export function clearTrackingCookies() {
  const names = document.cookie
    .split(";")
    .map((c) => c.split("=")[0].trim())
    .filter((n) => /^(_ga|_gid|_gat|_gcl|_fbp|_fbc|li_fat_id|li_giant|li_ec|li_hem|ln_or)/.test(n));
  const host = window.location.hostname;
  const domains = ["", host, "." + host, "." + host.split(".").slice(-2).join(".")];
  for (const name of names) {
    for (const d of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/${d ? "; domain=" + d : ""}`;
    }
  }
  try {
    for (const key of ["li_adsId", "lastExternalReferrer", "lastExternalReferrerTime"]) {
      window.localStorage.removeItem(key);
    }
  } catch {
    /* storage unavailable: nothing was stored */
  }
}

export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_CONSENT_EVENT));
}
