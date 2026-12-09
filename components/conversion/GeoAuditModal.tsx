"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import GeoAuditForm from "./GeoAuditForm";

const OPEN_EVENT = "alephic:open-geo-audit";

/** Opens the GEO audit modal from anywhere on the site. */
export function openGeoAudit() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

/**
 * Site-wide modal holding the GEO audit form.
 * - Native <dialog> + showModal(): the rest of the page becomes inert (focus stays
 *   inside), Escape closes it, and it carries the dialog role and modal state.
 * - The form is created on first open only, then kept while the dialog is closed,
 *   so answers survive closing and reopening. The modal lives in the root layout,
 *   so it also survives moving between pages.
 */
export default function GeoAuditModal() {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const pressStartedOnBackdrop = useRef(false);
  const [requested, setRequested] = useState(false);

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

  const close = () => dialog.current?.close();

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
        if (pressStartedOnBackdrop.current && e.target === e.currentTarget) close();
      }}
    >
      <div className="modal-bar">
        <button type="button" className="modal-close" aria-label="Close" onClick={close}>
          <X size={18} strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>
      <div className="modal-body">
        {requested && <GeoAuditForm titleId="geo-audit-modal-title" onClose={close} />}
      </div>
    </dialog>
  );
}
