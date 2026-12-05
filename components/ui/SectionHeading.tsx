import type { ReactNode } from "react";

export default function SectionHeading({
  title,
  children,
  id,
  as: Tag = "h2",
  className = "",
}: {
  title: ReactNode;
  children?: ReactNode;
  id?: string;
  as?: "h1" | "h2";
  className?: string;
}) {
  return (
    <div className={`max-w-[640px] ${className}`} data-reveal>
      <Tag id={id} className={Tag === "h1" ? "t-h1" : "t-h2"}>
        {title}
      </Tag>
      {children && <div className="t-body mt-4 text-fg-2">{children}</div>}
    </div>
  );
}
