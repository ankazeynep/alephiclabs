import type { LucideIcon } from "lucide-react";

export type Tile = { title: string; body: string; Icon: LucideIcon };

/** Three-up grid of icon cards (two-up on tablets, one column on phones). */
export default function TileGrid({ items, className = "" }: { items: Tile[]; className?: string }) {
  return (
    <ul className={`grid gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3 ${className}`}>
      {items.map(({ title, body, Icon }, i) => (
        <li key={title} className="card flex flex-col p-6 sm:p-7" data-reveal style={{ ["--i" as string]: i % 3 }}>
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-line bg-[#141414]"
          >
            <Icon size={16} strokeWidth={1.5} className="text-fg-2" />
          </span>
          <h3 className="t-h4 mt-5">{title}</h3>
          <p className="t-support mt-2.5 text-fg-2">{body}</p>
        </li>
      ))}
    </ul>
  );
}
