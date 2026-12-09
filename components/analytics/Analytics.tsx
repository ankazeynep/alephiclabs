"use client";

import Script from "next/script";
import { useEffect } from "react";
import { buttonLocation, gaMeasurementId, track, type AnalyticsEvent } from "@/lib/analytics";

/** Loads GA4 (when a Measurement ID is set) and reports clicks on buttons marked with data-track. */
export default function Analytics() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>("[data-track]");
      if (el) track(el.dataset.track as AnalyticsEvent, { button_location: buttonLocation(el) });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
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
