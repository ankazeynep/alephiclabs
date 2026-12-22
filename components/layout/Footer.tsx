import Link from "next/link";
import Wordmark from "./Wordmark";
import CookieSettingsLink from "@/components/analytics/CookieSettingsLink";
import { navItems, siteConfig } from "@/lib/site";

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-line-subtle bg-bg">
      <div className="container-x pb-6 pt-12">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div>
            <Wordmark />
            <p className="mt-3 text-[13px] text-fg-muted">{siteConfig.tagline}</p>
          </div>
          <nav aria-label="Footer">
            <ul className="grid grid-cols-2 gap-x-10 gap-y-1 xs:flex xs:gap-7">
              {navItems.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="hover-underline inline-flex h-11 items-center text-[13px] text-fg-muted transition-colors hover:text-fg"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line-subtle pt-6">
          <p className="text-[12px] text-fg-3">© {year} Alephic AI. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link
              href="/privacy"
              className="hover-underline text-[12px] text-fg-3 transition-colors hover:text-fg"
            >
              Privacy Policy
            </Link>
            <CookieSettingsLink />
          </div>
        </div>
      </div>
    </footer>
  );
}
