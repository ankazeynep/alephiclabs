"use client";

import Button, { buttonClass, type ButtonVariant } from "@/components/ui/Button";
import { ctaHref, ctaLabels, embedUrl } from "@/lib/conversion";
import { openGeoAudit } from "./GeoAuditModal";

export default function GeoAuditButton({
  variant = "secondary",
  className,
}: {
  variant?: ButtonVariant;
  className?: string;
}) {
  // Without an embed URL configured, fall back to the plain link.
  if (!embedUrl("audit")) {
    return (
      <Button href={ctaHref("audit")} variant={variant} className={className}>
        {ctaLabels.geoAudit}
      </Button>
    );
  }
  return (
    <button
      type="button"
      className={`${buttonClass(variant, false, className)} cursor-pointer`}
      aria-haspopup="dialog"
      aria-controls="geo-audit-modal"
      onClick={openGeoAudit}
    >
      {ctaLabels.geoAudit}
    </button>
  );
}
