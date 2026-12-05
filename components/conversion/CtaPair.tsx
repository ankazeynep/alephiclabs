import BookCallButton from "./BookCallButton";
import GeoAuditButton from "./GeoAuditButton";

/** Book a Free Call + Request a Free GEO Audit, stacking full-width on narrow screens. */
export default function CtaPair({
  primary = "primary",
  secondary = "secondary",
  className = "",
}: {
  primary?: "primary" | "secondary" | "primary-inverse";
  secondary?: "secondary" | "secondary-inverse";
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-3 xs:flex-row xs:flex-wrap ${className}`}>
      <BookCallButton variant={primary} className="w-full xs:w-auto" />
      <GeoAuditButton variant={secondary} className="w-full xs:w-auto" />
    </div>
  );
}
