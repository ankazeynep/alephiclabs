"use client";

import { buttonClass, type ButtonVariant } from "@/components/ui/Button";
import { ctaLabels } from "@/lib/conversion";
import { openGeoAudit } from "./GeoAuditModal";

/** Opens the site-wide GEO audit form modal. */
export default function GeoAuditButton({
  variant = "secondary",
  className,
}: {
  variant?: ButtonVariant;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`${buttonClass(variant, false, className)} cursor-pointer`}
      aria-haspopup="dialog"
      aria-controls="geo-audit-modal"
      data-track="geo_audit_request_click"
      onClick={openGeoAudit}
    >
      {ctaLabels.geoAudit}
    </button>
  );
}
