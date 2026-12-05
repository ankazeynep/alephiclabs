import Button, { type ButtonVariant } from "@/components/ui/Button";
import { ctaHref, ctaLabels } from "@/lib/conversion";

export default function GeoAuditButton({
  variant = "secondary",
  className,
}: {
  variant?: ButtonVariant;
  className?: string;
}) {
  return (
    <Button href={ctaHref("audit")} variant={variant} className={className}>
      {ctaLabels.geoAudit}
    </Button>
  );
}
