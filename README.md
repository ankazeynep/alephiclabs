# Alephic Labs — GEO & AEO website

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
| Booking / audit destinations and embeddable form URLs | `lib/conversion.ts` → `conversionConfig.bookCallUrl`, `geoAuditUrl`, `bookCallEmbedUrl`, `geoAuditEmbedUrl` (`formEmbedMinHeight` = 600) |
| Exact Alephic Labs purple | `app/globals.css` → `--brand-accent` (currently the neutral fallback `#f2f2f2`) |
| Production domain (canonical URLs, sitemap entries, robots sitemap line, JSON-LD `url`) | env `NEXT_PUBLIC_SITE_URL=https://…` |
| Prices | `lib/pricing.ts` |
| Market statistics | `lib/stats.ts` |
| Calculator defaults / formulas | `lib/calculator.ts` (tests in `lib/calculator.test.ts`) |
| People and LinkedIn URLs, page metadata | `lib/site.ts` |

## Shareable preview

`npm run build && npm run build:preview` writes `preview-dist/`: a single-page, hash-routed build of the same
components with relative paths only, for hosts that serve files under a sub-path (it is what the claude.ai
artifact preview uses). The production site is still the Next.js build above.
