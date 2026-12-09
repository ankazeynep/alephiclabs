"use client";

import { consentRequired, openCookieSettings } from "@/lib/consent";

/** Footer link that reopens the cookie banner. Hidden when no tracking tag is configured. */
export default function CookieSettingsLink() {
  if (!consentRequired) return null;
  return (
    <button
      type="button"
      onClick={openCookieSettings}
      className="hover-underline cursor-pointer text-[12px] text-fg-3 transition-colors hover:text-fg"
    >
      Cookie settings
    </button>
  );
}
