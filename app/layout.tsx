import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Manrope } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import RevealObserver from "@/components/layout/RevealObserver";
import GeoAuditModal from "@/components/conversion/GeoAuditModal";
import Analytics from "@/components/analytics/Analytics";
import CookieBanner from "@/components/analytics/CookieBanner";
import { gaMeasurementId } from "@/lib/analytics";
import { consentDefaultsScript } from "@/lib/consent";
import JsonLd from "@/components/seo/JsonLd";
import { organizationSchema } from "@/lib/schema";
import { siteConfig, siteUrl } from "@/lib/site";

const manrope = Manrope({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-manrope",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
  title: { default: "GEO & AEO Services | Alephic Labs", template: "%s | Alephic Labs" },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#080808",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${manrope.variable} ${plexMono.variable}`} suppressHydrationWarning>
      <head>
        <script
          // Enables entrance animations only when JavaScript is available.
          dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }}
        />
        {gaMeasurementId && (
          <script
            // Google Consent Mode: tracking stays off until the visitor accepts cookies.
            dangerouslySetInnerHTML={{ __html: consentDefaultsScript() }}
          />
        )}
      </head>
      <body>
        <Navbar />
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <Footer />
        <RevealObserver />
        <GeoAuditModal />
        <Analytics />
        <CookieBanner />
        <JsonLd data={organizationSchema()} />
      </body>
    </html>
  );
}
