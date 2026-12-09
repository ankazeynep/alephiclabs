import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { isExternal } from "@/lib/conversion";

export type ButtonVariant = "primary" | "secondary" | "primary-inverse" | "secondary-inverse";

type Props = {
  href: string;
  children: ReactNode;
  variant?: ButtonVariant;
  icon?: boolean;
  compact?: boolean;
  className?: string;
  /** Analytics event to report when clicked (see lib/analytics.ts). */
  track?: string;
};

/** Class list shared by link buttons and <button> elements that open a dialog. */
export function buttonClass(variant: ButtonVariant = "primary", compact = false, className = "") {
  return `btn btn-${variant} ${variant.endsWith("inverse") ? "btn-inverse-focus" : ""} ${
    compact ? "btn-compact" : ""
  } ${className}`;
}

export default function Button({
  href,
  children,
  variant = "primary",
  icon = false,
  compact = false,
  className = "",
  track,
}: Props) {
  const cls = buttonClass(variant, compact, className);
  const content = (
    <>
      <span>{children}</span>
      {icon && <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />}
    </>
  );
  if (isExternal(href)) {
    return (
      <a href={href} className={cls} target="_blank" rel="noopener noreferrer" data-track={track}>
        {content}
      </a>
    );
  }
  return (
    <Link href={href} className={cls} data-track={track}>
      {content}
    </Link>
  );
}
