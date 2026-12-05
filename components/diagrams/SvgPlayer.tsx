"use client";

import { useEffect, useRef } from "react";
import type { ReactNode, SVGProps } from "react";

/** Inline SVG whose SMIL animations only run while it is on screen. */
export default function SvgPlayer({ children, ...props }: SVGProps<SVGSVGElement> & { children: ReactNode }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    svg.pauseAnimations();
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? svg.unpauseAnimations() : svg.pauseAnimations()), {
      threshold: 0.15,
    });
    io.observe(svg);
    return () => io.disconnect();
  }, []);
  return (
    <svg ref={ref} {...props}>
      {children}
    </svg>
  );
}
