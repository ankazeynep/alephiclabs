"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { buttonLocation, gaMeasurementId, track, type AnalyticsEvent } from "@/lib/analytics";
import { CONSENT_CHANGED_EVENT, readConsent } from "@/lib/consent";
import { disableLinkedinInsight, enableLinkedinInsight, trackLinkedinPageView } from "@/lib/linkedinInsight";
import { disableMetaPixel, enableMetaPixel } from "@/lib/metaPixel";

/**
 * Loads GA4 and, once cookies are accepted, the Meta Pixel and LinkedIn Insight Tag (when
 * their IDs are set), and reports clicks on buttons marked with data-track.
 */
export default function Analytics() {
  const pathname = usePathname();
  const lastPath = useRef(pathname);

  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    trackLinkedinPageView();
  }, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>("[data-track]");
      if (el) track(el.dataset.track as AnalyticsEvent, { button_location: buttonLocation(el) });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    const accept = () => {
      enableMetaPixel();
      enableLinkedinInsight();
    };
    const decline = () => {
      disableMetaPixel();
      disableLinkedinInsight();
    };
    if (readConsent() === "granted") accept();
    const onConsent = (e: Event) => ((e as CustomEvent).detail === "granted" ? accept() : decline());
    window.addEventListener(CONSENT_CHANGED_EVENT, onConsent);
    return () => window.removeEventListener(CONSENT_CHANGED_EVENT, onConsent);
  }, []);

  if (!gaMeasurementId) return null;
  // Consent defaults ("denied" until the visitor accepts) are set earlier, in <head> (lib/consent.ts).
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`} strategy="afterInteractive" />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaMeasurementId}');`}
      </Script>
    </>
  );
}
