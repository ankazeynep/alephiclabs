"use client";

import { useId, useState } from "react";
import type { ReactNode } from "react";
import { Minus, Plus } from "lucide-react";

export type AccordionItem = { id: string; title: string; content: ReactNode };

/**
 * Single-open accordion with thin separators. All items start collapsed.
 * Panels are always rendered (content stays in the server HTML) and are
 * removed from the accessibility tree with visibility:hidden when closed.
 */
export default function Accordion({
  items,
  headingLevel = 3,
  className = "",
}: {
  items: AccordionItem[];
  headingLevel?: 3 | 4;
  className?: string;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const base = useId();
  const Heading = headingLevel === 3 ? "h3" : "h4";

  return (
    <div className={`border-t border-line ${className}`}>
      {items.map((item) => {
        const isOpen = open === item.id;
        const btnId = `${base}-${item.id}-b`;
        const panelId = `${base}-${item.id}-p`;
        const Icon = isOpen ? Minus : Plus;
        return (
          <div key={item.id} className="border-b border-line">
            <Heading className="m-0">
              <button
                id={btnId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : item.id)}
                className="flex min-h-11 w-full items-center justify-between gap-6 py-5 text-left text-[15px] font-semibold leading-[1.45] tracking-[-0.01em] text-fg"
              >
                <span>{item.title}</span>
                <Icon size={16} strokeWidth={1.5} aria-hidden="true" className="flex-none text-fg-muted" />
              </button>
            </Heading>
            <div
              id={panelId}
              role="region"
              aria-labelledby={btnId}
              className="acc-panel"
              data-open={isOpen ? "true" : undefined}
            >
              <div className="overflow-hidden">
                <div className="t-support max-w-[640px] space-y-3 pb-5 text-fg-2">{item.content}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
