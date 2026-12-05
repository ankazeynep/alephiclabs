import { ArrowUpRight } from "lucide-react";

export default function SourceLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="t-caption group inline-flex items-start gap-1.5 text-fg-muted transition-colors hover:text-fg"
    >
      <span className="hover-underline">
        Source: {label}
        <span className="sr-only"> (opens in a new tab)</span>
      </span>
      <ArrowUpRight size={12} strokeWidth={1.5} aria-hidden="true" className="mt-[3px] flex-none" />
    </a>
  );
}
