import Button, { type ButtonVariant } from "@/components/ui/Button";
import { ctaHref, ctaLabels } from "@/lib/conversion";

export default function BookCallButton({
  variant = "primary",
  compact,
  icon = true,
  className,
}: {
  variant?: ButtonVariant;
  compact?: boolean;
  icon?: boolean;
  className?: string;
}) {
  return (
    <Button
      href={ctaHref("call")}
      variant={variant}
      compact={compact}
      icon={icon}
      className={className}
      track="book_call_click"
    >
      {ctaLabels.bookCall}
    </Button>
  );
}
