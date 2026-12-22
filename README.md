# Alephic AI — GEO & AEO website

Next.js (App Router) · TypeScript · Tailwind CSS v4 · Lucide · custom SVG/CSS diagrams.

```bash
npm install
npm run dev          # http://localhost:3000
npm run build && npm start
npm run typecheck && npm run lint && npm test
npm run test:e2e     # functional checks against a running server (needs Playwright + Chromium)
```

## Configuration to complete before launch

| What | Where |
|---|---|
| Booking destination | `lib/conversion.ts` → `conversionConfig.bookCallUrl` (and optional `bookCallEmbedUrl`) |
| GEO audit form → Notion | Questions in `lib/geoAuditForm.ts`; server route `app/api/geo-audit/route.ts`. Set env `NOTION_TOKEN` (secret of a Notion integration with access to the "Free GEO Audit Requests (Website)" database). Optional env `NOTION_GEO_AUDIT_DATABASE_ID` overrides the database. Needs server hosting (not `STATIC_EXPORT`). |
| Exact Alephic AI purple | `app/globals.css` → `--brand-accent` (currently the neutral fallback `#f2f2f2`) |
| Production domain (canonical URLs, sitemap entries, robots sitemap line, JSON-LD `url`) | env `NEXT_PUBLIC_SITE_URL=https://…` |
| Google Analytics 4 | env `NEXT_PUBLIC_GA_MEASUREMENT_ID=G-…`. Events: `book_call_click`, `geo_audit_request_click` (both with `button_location`), `generate_lead` (audit form saved). See `lib/analytics.ts`. |
| Meta Pixel | env `NEXT_PUBLIC_META_PIXEL_ID=…`. Loaded only after cookies are accepted. Events: `PageView`, `Lead` (audit form saved), `Contact` ("Book a Free Call" click), custom `GeoAuditRequestClick`. See `lib/metaPixel.ts`. |
| LinkedIn Insight Tag | env `NEXT_PUBLIC_LINKEDIN_PARTNER_ID=…`. Loaded only after cookies are accepted; declining later reloads the page without it. Reports page views and, by itself, button clicks. See `lib/linkedinInsight.ts`. |
| Cookie consent | Shown automatically when a tracking tag is configured. Google Consent Mode v2: analytics and ads storage are denied until the visitor accepts; the choice is kept in localStorage and can be changed via "Cookie settings" in the footer. See `lib/consent.ts`. |
| Prices | `lib/pricing.ts` |
| Market statistics | `lib/stats.ts` |
| Calculator defaults / formulas | `lib/calculator.ts` (tests in `lib/calculator.test.ts`) |
| People and LinkedIn URLs, page metadata | `lib/site.ts` |

## Shareable preview

`npm run build && npm run build:preview` writes `preview-dist/`: a single-page, hash-routed build of the same
components with relative paths only, for hosts that serve files under a sub-path (it is what the claude.ai
artifact preview uses). The production site is still the Next.js build above.
