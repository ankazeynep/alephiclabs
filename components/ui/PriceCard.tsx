import { Check } from "lucide-react";
import type { ReactNode } from "react";

export default function PriceCard({
  name,
  price,
  note,
  features,
  children,
  footer,
  headingLevel = "h3",
}: {
  name: string;
  price: string;
  note?: string;
  features?: string[];
  children?: ReactNode;
  footer?: ReactNode;
  headingLevel?: "h3" | "h4";
}) {
  const H = headingLevel;
  return (
    <div className="card flex h-full flex-col p-7">
      <H className="t-product text-fg">{name}</H>
      <p className="t-price mt-4 text-fg">{price}</p>
      {note && <p className="t-caption mt-1 text-fg-muted">{note}</p>}
      {children && <div className="t-support mt-4 text-fg-2">{children}</div>}
      {features && (
        <ul className="mt-6 space-y-2.5 border-t border-line pt-5">
          {features.map((f) => (
            <li key={f} className="flex items-start gap-2.5 text-[14px] leading-[1.5] text-fg-2">
              <Check size={14} strokeWidth={1.5} aria-hidden="true" className="mt-[4px] flex-none text-fg-muted" />
              {f}
            </li>
          ))}
        </ul>
      )}
      {footer && <div className="mt-auto pt-7">{footer}</div>}
    </div>
  );
}
