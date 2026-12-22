// Hash router for the single-file preview build.
import { useSyncExternalStore } from "react";

export const pages = ["home", "about", "geo-aeo", "paid-media", "ai-agents", "contact", "privacy"] as const;
export type Page = (typeof pages)[number];
const sectionOwner: Record<string, Page> = {
  teaching: "geo-aeo",
  strategy: "geo-aeo",
  execution: "geo-aeo",
  pricing: "geo-aeo",
  // Old page names, now merged into GEO & AEO.
  services: "geo-aeo",
  people: "contact",
  "form-call": "contact",
  "form-audit": "contact",
};

export type Route = { page: Page; section?: string; intent?: "call" | "audit" };

export function parse(hash: string): Route {
  const h = hash.replace(/^#/, "");
  if (h === "contact-audit") return { page: "contact", intent: "audit" };
  if (h === "contact-call") return { page: "contact", intent: "call" };
  if ((pages as readonly string[]).includes(h)) return { page: h as Page };
  if (sectionOwner[h]) return { page: sectionOwner[h], section: h };
  return { page: "home", section: h || undefined };
}

/** Convert a site path such as "/geo-aeo#teaching" or "/contact?intent=audit" into a hash. */
export function toHash(href: string): string {
  if (/^(https?:|mailto:|tel:)/.test(href)) return href;
  if (href.startsWith("#")) return href;
  const [pathAndQuery, frag] = href.split("#");
  const [path, query] = pathAndQuery.split("?");
  const page = path.replace(/^\/|\/$/g, "") || "home";
  if (frag) return `#${frag}`;
  if (page === "contact" && query) {
    const intent = new URLSearchParams(query).get("intent");
    if (intent === "audit" || intent === "call") return `#contact-${intent}`;
  }
  return `#${page}`;
}

const subscribe = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => "");
  return parse(hash);
}
