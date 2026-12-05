"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Reveals [data-reveal] blocks and starts .bar-anim charts once they enter the
 * viewport. Content is only hidden when the inline head script has added the
 * .js class, so nothing depends on JavaScript to be readable.
 */
export default function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const selector = "[data-reveal]:not(.is-in), .bar-anim:not(.is-in)";
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -5% 0px" },
    );
    const observeAll = () => document.querySelectorAll(selector).forEach((el) => io.observe(el));
    observeAll();
    const mo = new MutationObserver(observeAll);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);

  return null;
}
