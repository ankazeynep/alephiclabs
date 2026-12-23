// Builds a single-page, hash-routed preview of the site into preview-dist/ with
// only relative paths, for hosts that serve files under a sub-path.
// Run `npm run build` first: the compiled CSS and fonts are reused from .next/.
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "preview-dist");
const nextStatic = path.join(root, ".next/static");

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, "media"), { recursive: true });

await build({
  entryPoints: [path.join(root, "scripts/preview/main.tsx")],
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2020",
  jsx: "automatic",
  outfile: path.join(out, "app.js"),
  alias: {
    "next/image": path.join(root, "scripts/preview/image.tsx"),
    "next/link": path.join(root, "scripts/preview/link.tsx"),
    "next/navigation": path.join(root, "scripts/preview/navigation.ts"),
    "@": root,
  },
  define: {
    "process.env.NODE_ENV": '"production"',
    "process.env.NEXT_PUBLIC_SITE_URL": '""',
    // The claude.ai preview host blocks iframes from other sites.
    "process.env.NEXT_PUBLIC_PREVIEW_HOST": '"1"',
  },
  logLevel: "warning",
});

fs.cpSync(path.join(root, "public"), out, { recursive: true });

const cssDir = path.join(nextStatic, "css");
let css = fs.readdirSync(cssDir).filter((f) => f.endsWith(".css")).map((f) => fs.readFileSync(path.join(cssDir, f), "utf8")).join("\n");
for (const f of fs.readdirSync(path.join(nextStatic, "media"))) {
  if (css.includes(f)) fs.copyFileSync(path.join(nextStatic, "media", f), path.join(out, "media", f));
}
css = css.replaceAll("/_next/static/media/", "media/");
fs.writeFileSync(path.join(out, "styles.css"), css);

// next/font variable classes, read from the built home page.
const html = fs.readFileSync(path.join(root, ".next/server/app/index.html"), "utf8");
const htmlClass = html.match(/<html[^>]*class="([^"]+)"/)?.[1] ?? "";

fs.writeFileSync(
  path.join(out, "index.html"),
  `<!DOCTYPE html>
<html lang="en" class="${htmlClass}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#080808">
<title>Alephic AI | GEO &amp; AEO, Paid Media and AI Agents</title>
<script>document.documentElement.classList.add('js')</script>
<link rel="stylesheet" href="styles.css">
</head>
<body>
<div id="root"></div>
<script type="module" src="app.js"></script>
</body>
</html>
`,
);
console.log("preview-dist ready:", fs.readdirSync(out).join(", "));
