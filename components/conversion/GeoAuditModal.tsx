"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { conversionConfig, ctaLabels, embedUrl } from "@/lib/conversion";

const OPEN_EVENT = "alephic:open-geo-audit";
/** Set only in the claude.ai preview build, whose host refuses iframes from other sites. */
const previewHost = process.env.NEXT_PUBLIC_PREVIEW_HOST === "1";

/** Opens the GEO audit modal from anywhere on the site. */
export function openGeoAudit() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

/**
 * Site-wide modal holding the Notion GEO audit form.
 * - Native <dialog> + showModal(): the rest of the page becomes inert (focus stays
 *   inside), Escape closes it, and it carries the dialog role and modal state.
 * - The iframe is created on first open only, then kept in the DOM while the
 *   dialog is closed, so anything typed survives closing and reopening. The modal
 *   lives in the root layout, so it also survives moving between pages.
 */
export default function GeoAuditModal() {
  const src = embedUrl("audit");
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const pressStartedOnBackdrop = useRef(false);
  const [requested, setRequested] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const open = () => {
      const d = dialog.current;
      if (!d || d.open) return;
      opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const html = document.documentElement;
      const scrollbar = window.innerWidth - html.clientWidth;
      if (scrollbar > 0) html.style.paddingRight = `${scrollbar}px`;
      html.classList.add("modal-open");
      setRequested(true);
      d.showModal();
    };
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, []);

  if (!src) return null;

  const onClose = () => {
    const html = document.documentElement;
    html.classList.remove("modal-open");
    html.style.paddingRight = "";
    opener.current?.focus();
  };

  return (
    <dialog
      ref={dialog}
      id="geo-audit-modal"
      className="modal"
      aria-labelledby="geo-audit-modal-title"
      onClose={onClose}
      // Close on a click outside the panel; the backdrop is part of the <dialog> element.
      onPointerDown={(e) => (pressStartedOnBackdrop.current = e.target === e.currentTarget)}
      onClick={(e) => {
        if (pressStartedOnBackdrop.current && e.target === e.currentTarget) dialog.current?.close();
      }}
    >
      <div className="modal-bar">
        <h2 id="geo-audit-modal-title" className="sr-only">
          {ctaLabels.geoAudit}
        </h2>
        <button type="button" className="modal-close" aria-label="Close" onClick={() => dialog.current?.close()}>
          <X size={18} strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>
      {previewHost ? (
        <div className="modal-body grid place-items-center p-8 text-center">
          <div className="max-w-[420px] space-y-4 text-[15px] leading-relaxed text-[#3a3a3a]">
            <p>
              This preview can&apos;t display forms from other websites. On the live website, the GEO audit form appears
              here.
            </p>
            <p>
              <a
                href={conversionConfig.geoAuditUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4"
              >
                Open the form in a new tab
              </a>
            </p>
          </div>
        </div>
      ) : (
        <div className="modal-body" aria-busy={!loaded}>
          {!loaded && (
            <div className="modal-loading" role="status">
              <span className="modal-spinner" aria-hidden="true" />
              <span className="sr-only">Loading form</span>
            </div>
          )}
          {requested && (
            <iframe
              src={src}
              title={`${ctaLabels.geoAudit} form`}
              className={loaded ? "" : "opacity-0"}
              onLoad={() => setLoaded(true)}
            />
          )}
        </div>
      )}
    </dialog>
  );
}
