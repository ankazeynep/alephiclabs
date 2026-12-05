"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Responsive iframe for an approved booking or audit form provider.
 * Listens for height messages from the embedded origin (the common
 * `{ height }` shape and Calendly's `calendly.page_height` event) so
 * providers that announce their size can resize the frame.
 */
export default function FormEmbed({
  src,
  title,
  minHeight = 600,
}: {
  src: string;
  title: string;
  minHeight?: number;
}) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(minHeight);

  useEffect(() => {
    let origin = "";
    try {
      origin = new URL(src).origin;
    } catch {
      return;
    }
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== origin || e.source !== ref.current?.contentWindow) return;
      const d = e.data as { height?: unknown; event?: string; payload?: { height?: unknown } } | null;
      const raw = d?.event === "calendly.page_height" ? d.payload?.height : d?.height;
      const h = typeof raw === "number" ? raw : parseFloat(String(raw ?? ""));
      if (Number.isFinite(h) && h > 0) setHeight(Math.max(minHeight, Math.ceil(h)));
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [src, minHeight]);

  return (
    <div className="w-full overflow-hidden rounded-[10px] border border-line bg-surface">
      <iframe
        ref={ref}
        src={src}
        title={title}
        loading="lazy"
        className="block w-full max-w-full border-0"
        style={{ minHeight, height }}
      />
    </div>
  );
}
