"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import Wordmark from "./Wordmark";
import BookCallButton from "@/components/conversion/BookCallButton";
import { navItems } from "@/lib/site";

const isActive = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);

  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className="sticky top-0 z-[100] border-b border-line-subtle"
      style={{ background: "rgba(8, 8, 8, 0.92)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)" }}
    >
      <a
        href="#main"
        className="sr-only-focusable btn btn-primary absolute left-4 top-3 z-10"
      >
        Skip to content
      </a>
      <div className="container-x flex h-[var(--nav-height)] items-center justify-between gap-3 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <Wordmark className="max-[359px]:text-[17px]" />

        <nav aria-label="Primary" className="hidden lg:block">
          <ul className="flex items-center gap-7">
            {navItems.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`t-nav relative flex h-11 items-center transition-colors duration-150 ${
                      active ? "text-fg" : "text-fg-muted hover:text-fg"
                    }`}
                  >
                    {item.label}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-[6px] left-1/2 h-[3px] w-[3px] -translate-x-1/2 rounded-full bg-accent"
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center justify-end gap-2">
          <BookCallButton compact icon={false} className="max-[359px]:px-3 lg:hidden" />
          <BookCallButton compact className="hidden lg:inline-flex" />
          <button
            type="button"
            className="-mr-2 inline-flex h-11 w-11 items-center justify-center rounded-md text-fg lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={18} strokeWidth={1.5} /> : <Menu size={18} strokeWidth={1.5} />}
          </button>
        </div>
      </div>

      <nav
        id="mobile-menu"
        aria-label="Primary"
        hidden={!open}
        className="border-t border-line-subtle lg:hidden"
      >
        <ul className="container-x flex flex-col py-2">
          {navItems.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-12 items-center gap-3 border-b border-line-subtle text-[15px] font-medium last:border-0 ${
                    active ? "text-fg" : "text-fg-muted"
                  }`}
                >
                  {item.label}
                  {active && <span aria-hidden="true" className="h-[3px] w-[3px] rounded-full bg-accent" />}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
