"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  OPEN_CONSENT_EVENT,
  consentRequired,
  readConsent,
  saveConsent,
  type ConsentChoice,
} from "@/lib/consent";

/** Cookie consent banner: dark frosted glass, bottom of the screen, two equal choices. */
export default function CookieBanner() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<ConsentChoice | null>(null);
  const focusOnOpen = useRef(false);
  const titleRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (!consentRequired) return;
    const saved = readConsent();
    setCurrent(saved);
    if (!saved) setOpen(true);
    const reopen = () => {
      setCurrent(readConsent());
      focusOnOpen.current = true;
      setOpen(true);
    };
    window.addEventListener(OPEN_CONSENT_EVENT, reopen);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
  }, []);

  useEffect(() => {
    if (open && focusOnOpen.current) {
      focusOnOpen.current = false;
      titleRef.current?.focus();
    }
  }, [open]);

  if (!consentRequired || !open) return null;

  const choose = (choice: ConsentChoice) => {
    saveConsent(choice);
    setCurrent(choice);
    setOpen(false);
  };

  return (
    <section className="cookie-banner" role="region" aria-labelledby="cookie-banner-title">
      <p className="eyebrow">COOKIES</p>
      <p id="cookie-banner-title" ref={titleRef} tabIndex={-1} className="cookie-title">
        Your privacy, your choice.
      </p>
      <p className="cookie-text">
        We use analytics and advertising cookies to understand how visitors use this site and
        which campaigns bring them here. They are only set if you accept. You can change your
        choice at any time under Cookie settings in the footer. Read our{" "}
        <Link href="/privacy" className="text-link">
          Privacy Policy
        </Link>
        .
      </p>
      {current && (
        <p className="cookie-current">
          Current choice: {current === "granted" ? "accepted" : "declined"}.
        </p>
      )}
      <div className="cookie-actions">
        <button type="button" className="btn btn-secondary cursor-pointer" onClick={() => choose("denied")}>
          Decline
        </button>
        <button type="button" className="btn btn-primary cursor-pointer" onClick={() => choose("granted")}>
          Accept
        </button>
      </div>
    </section>
  );
}
