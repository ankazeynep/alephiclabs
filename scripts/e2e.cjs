/**
 * Functional checks against a running server (default http://localhost:3000).
 * Requires Playwright with Chromium available: node scripts/e2e.cjs [baseUrl]
 * Set E2E_GA=1 when the server was built with NEXT_PUBLIC_GA_MEASUREMENT_ID, to test
 * the cookie banner and Consent Mode; otherwise the checks confirm no banner shows.
 */
const { chromium } = require("playwright");
const assert = require("node:assert/strict");

const BASE = process.argv[2] || "http://localhost:3000";
const GA = process.env.E2E_GA === "1";
// Set E2E_META to the Pixel ID the server was built with. Meta is never contacted: its script is replaced by an empty one.
const META = process.env.E2E_META || "";
// Same for the LinkedIn Partner ID.
const LINKEDIN = process.env.E2E_LINKEDIN || "";
const routes = {
  "/": "Alephic AI | GEO & AEO, Paid Media and AI Agents",
  "/about": "About Us | Alephic AI",
  "/geo-aeo": "GEO & AEO Services: Training, Strategy, Execution and Pricing | Alephic AI",
  "/paid-media": "Paid Media Management: Google, Meta and LinkedIn Ads | Alephic AI",
  "/ai-agents": "Custom AI Agents for Your Business | Alephic AI",
  "/contact": "Contact Alephic AI | Book a Free Call",
};
const banned = ["Get Started", "Learn More", "Buy Now", "Get the Course", "Schedule a Consultation", "Get a Quote", "Contact Sales", "Book Your Session", "Discover More", "Sign Up"];

let passed = 0;
async function check(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  ok  ${name}`);
  } catch (e) {
    console.log(`  FAIL ${name}\n       ${e.message.split("\n").filter(Boolean).slice(0, 4).join(" | ")}`);
    process.exitCode = 1;
  }
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await check(GA ? "cookie banner: consent defaults, decline, reopen, accept" : "no cookie banner without a tracking tag", async () => {
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const banner = page.getByRole("region", { name: "Your privacy, your choice." });
    const settings = page.locator("footer").getByRole("button", { name: "Cookie settings" });
    if (!GA) {
      assert.equal(await banner.count(), 0, "banner shown without a tracking tag");
      assert.equal(await settings.count(), 0, "footer link shown without a tracking tag");
      return;
    }
    const consent = () =>
      page.evaluate(() => (window.dataLayer || []).filter((a) => a[0] === "consent").map((a) => [a[1], a[2].analytics_storage, a[2].ad_user_data]));
    await banner.waitFor();
    assert.deepEqual((await consent())[0], ["default", "denied", "denied"], "consent must default to denied before the tag");
    const firstConsent = await page.evaluate(() => (window.dataLayer || []).findIndex((a) => a[0] === "consent"));
    const firstConfig = await page.evaluate(() => (window.dataLayer || []).findIndex((a) => a[0] === "config"));
    assert.ok(firstConsent >= 0 && firstConsent < firstConfig, "consent default must come before config");
    const box = await banner.boundingBox();
    assert.ok(box.width <= 460 && box.y + box.height <= 900, "banner sits inside the viewport");
    const btns = await banner.getByRole("button").evaluateAll((b) => b.map((x) => [x.textContent, Math.round(x.getBoundingClientRect().width)]));
    assert.deepEqual(btns.map((b) => b[0]), ["Decline", "Accept"]);
    assert.equal(btns[0][1], btns[1][1], "Decline and Accept are the same size");
    await page.evaluate(() => (document.cookie = "_ga=GA1.1.123; path=/"));
    await banner.getByRole("button", { name: "Decline" }).click();
    assert.equal(await banner.count(), 0);
    assert.deepEqual((await consent()).at(-1), ["update", "denied", "denied"]);
    assert.ok(!(await page.evaluate(() => document.cookie)).includes("_ga="), "declining removes Google cookies");
    await page.reload({ waitUntil: "networkidle" });
    assert.equal(await banner.count(), 0, "a saved choice is not asked again");
    assert.deepEqual((await consent()).map((c) => c[0]), ["default"], "declined visitors stay denied");
    await settings.click();
    await banner.waitFor();
    assert.ok(await banner.getByText("Current choice: declined.").isVisible());
    assert.equal(await page.evaluate(() => document.activeElement.id), "cookie-banner-title", "focus moves to the banner");
    await banner.getByRole("button", { name: "Accept" }).click();
    assert.deepEqual((await consent()).at(-1), ["update", "granted", "granted"]);
    await page.reload({ waitUntil: "networkidle" });
    assert.deepEqual((await consent()).map((c) => c.slice(0, 2)), [["default", "denied"], ["update", "granted"]], "an acceptance is restored on return");
    const m = await browser.newPage({ viewport: { width: 375, height: 812 } });
    await m.goto(BASE + "/contact", { waitUntil: "networkidle" });
    const mb = await m.getByRole("region", { name: "Your privacy, your choice." }).boundingBox();
    assert.ok(mb.x >= 12 && mb.x + mb.width <= 363 && mb.y + mb.height <= 812, `mobile banner fits: ${JSON.stringify(mb)}`);
    await m.close();
  });

  for (const [path, title] of Object.entries(routes)) {
    await check(`route ${path} loads with title, one h1, nav state`, async () => {
      const res = await page.goto(BASE + path, { waitUntil: "networkidle" });
      assert.equal(res.status(), 200);
      assert.equal(await page.title(), title);
      assert.equal(await page.locator("h1").count(), 1);
      const current = await page.locator('header nav[aria-label="Primary"] >> [aria-current="page"]').first().getAttribute("href");
      assert.equal(current, path);
      const CALL = "https://calendar.app.google/4kQJ8nEeZD3A67Rh7";
      for (const [label, url] of [["Book a Free Call", CALL]]) {
        const links = await page.locator("a", { hasText: new RegExp(`^${label}$`) }).evaluateAll((a) =>
          a.map((x) => [x.getAttribute("href"), x.getAttribute("target")]));
        if (label === "Book a Free Call") assert.ok(links.length > 0);
        assert.ok(links.every(([h, t]) => h === url && t === "_blank"), `${label} links ${JSON.stringify(links)}`);
      }
      assert.equal(await page.locator("a", { hasText: /^Request a Free GEO Audit$/ }).count(), 0, "audit CTAs must not be links");
      const auditBtns = await page.locator("button", { hasText: /^Request a Free GEO Audit$/ }).evaluateAll((b) => b.map((x) => x.getAttribute("aria-haspopup")));
      assert.ok(auditBtns.every((h) => h === "dialog"), `audit buttons ${auditBtns}`);
      const text = await page.locator("body").innerText();
      for (const b of banned) assert.ok(!text.includes(b), `banned label "${b}"`);
      const ext = await page.locator('a[target="_blank"]').evaluateAll((a) => a.map((x) => x.getAttribute("rel")));
      assert.ok(ext.every((r) => r && r.includes("noopener")), "external links need rel=noopener");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(overflow <= 0, `horizontal overflow ${overflow}`);
    });
  }

  await check("privacy policy: complete, linked from the footer and the audit form", async () => {
    await page.goto(BASE + "/about", { waitUntil: "networkidle" });
    await page.locator("footer").getByRole("link", { name: "Privacy Policy" }).click();
    await page.waitForURL("**/privacy");
    assert.equal(await page.title(), "Privacy Policy | Alephic AI");
    assert.equal(await page.locator("h1").innerText(), "Privacy Policy");
    const text = await page.locator("main").innerText();
    for (const t of ["Vercel", "Notion", "Google Calendar", "Google Analytics", "Meta Pixel", "_fbp", "LinkedIn Insight Tag", "li_fat_id"]) assert.ok(text.includes(t), `missing ${t}`);
    assert.ok(process.env.E2E_DRAFT || !/\[[^\]]+\]/.test(text), "unfilled placeholder in the published policy");
    assert.ok((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, "horizontal overflow");
    await page.goto(BASE + "/contact", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Request a Free GEO Audit" }).click();
    assert.equal(await page.locator("dialog").getByRole("link", { name: /Privacy Policy/ }).getAttribute("href"), "/privacy");
  });

  await check("about page: both team profiles, with Umay's photo", async () => {
    await page.goto(BASE + "/about", { waitUntil: "networkidle" });
    const h2 = await page.locator("main h2").allInnerTexts();
    assert.deepEqual(h2.slice(0, 2), ["Alperen Şirin", "Umay Zeynep Polat"]);
    const photo = page.getByRole("img", { name: "Portrait of Umay Zeynep Polat" });
    await photo.scrollIntoViewIfNeeded();
    await page.waitForFunction((i) => i.complete && i.naturalWidth > 0, await photo.elementHandle());
  });

  await check("navbar booking CTA stays visible while scrolling", async () => {
    await page.goto(BASE + "/geo-aeo", { waitUntil: "networkidle" });
    await page.mouse.wheel(0, 3000);
    await page.waitForTimeout(300);
    const box = await page.locator("header a", { hasText: "Book a Free Call" }).last().boundingBox();
    assert.ok(box && box.y >= 0 && box.y < 68);
  });

  await check("navbar navigation moves between pages", async () => {
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    await page.locator('header nav[aria-label="Primary"] a', { hasText: "Paid Media" }).first().click();
    await page.waitForURL("**/paid-media");
    assert.equal(await page.locator("h1").innerText(), "Pay for customers.\nNot for clicks.");
    await page.locator('header nav[aria-label="Primary"] a', { hasText: "AI Agents" }).first().click();
    await page.waitForURL("**/ai-agents");
    await page.locator('header nav[aria-label="Primary"] a', { hasText: "GEO & AEO" }).first().click();
    await page.waitForURL("**/geo-aeo");
    assert.equal(await page.locator("h1").innerText(), "Be the answer.\nNot the alternative.");
  });

  await check("calculator default values", async () => {
    await page.goto(BASE + "/geo-aeo", { waitUntil: "networkidle" });
    const txt = await page.locator('form[aria-label="Revenue opportunity assumptions"] + div').innerText();
    for (const v of ["3,360", "100.8", "20.16", "$40,320", "$483,840", "672", "4.03", "$8,064", "$96,768"]) assert.ok(txt.includes(v), `missing ${v}`);
  });

  await check("calculator updates, clamps, handles zero and resets", async () => {
    const demand = page.getByLabel("Monthly search demand", { exact: true });
    const results = page.locator('form[aria-label="Revenue opportunity assumptions"] + div');
    await demand.fill("24000");
    assert.ok((await results.innerText()).includes("6,720"));
    await demand.fill("0");
    assert.ok((await results.innerText()).includes("$0"));
    const ai = page.locator('input[type="number"]').nth(1);
    await ai.fill("150");
    await ai.blur();
    assert.equal(await ai.inputValue(), "100");
    await demand.fill("-50");
    await demand.blur();
    assert.equal(await demand.inputValue(), "0");
    await page.getByRole("button", { name: "Reset assumptions" }).click();
    assert.equal(await demand.inputValue(), "12000");
    assert.ok((await results.innerText()).includes("$483,840"));
    const slider = page.locator('input[type="range"]').first();
    await slider.focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await ai.inputValue(), "41");
  });

  await check("contact page: CTA buttons first (opening in a new tab), then questions copy and LinkedIn profiles", async () => {
    await page.goto(BASE + "/contact?intent=audit", { waitUntil: "networkidle" });
    const main = page.locator("main");
    const call = main.getByRole("link", { name: "Book a Free Call" });
    const audit = main.getByRole("button", { name: "Request a Free GEO Audit" });
    assert.equal(await call.getAttribute("target"), "_blank");
    assert.equal(await audit.getAttribute("aria-haspopup"), "dialog");
    assert.equal(await main.getByRole("radio").count(), 0, "no radio selector");
    const photo = main.getByRole("img", { name: "Portrait of Umay Zeynep Polat" });
    await photo.scrollIntoViewIfNeeded();
    await page.waitForFunction((i) => i.complete && i.naturalWidth > 0, await photo.elementHandle());
    const order = await main.evaluate((m) => {
      const t = m.innerText;
      return [t.indexOf("Request a Free GEO Audit"), t.indexOf("Have questions?"), t.indexOf("Umay Zeynep Polat")];
    });
    assert.ok(order[0] < order[1] && order[1] < order[2], `order ${order}`);
    assert.ok(!(await main.innerText()).includes("Online booking is currently being set up."));
    assert.equal(await page.locator("iframe").count(), 0);
    assert.equal(await page.locator("form").count(), 0, "no fake forms on contact page");
  });

  await check("GEO audit modal: opens in place, traps focus, closes and keeps answers", async () => {
    await page.goto(BASE + "/geo-aeo#pricing", { waitUntil: "networkidle" });
    assert.equal(await page.locator("dialog form").count(), 0, "form must not render before opening");
    const url = page.url();
    const btn = page.locator("main button", { hasText: "Request a Free GEO Audit" }).first();
    const dlg = page.locator("dialog#geo-audit-modal");
    await btn.click();
    await dlg.waitFor({ state: "visible" });
    assert.ok(await dlg.evaluate((d) => d.matches(":modal")));
    assert.equal(await page.locator("#geo-audit-modal-title").innerText(), "Get Your GEO Audit. It’s on the house!");
    assert.equal(await page.locator("dialog iframe").count(), 0, "no third-party frame");
    assert.equal(page.url(), url);
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).overflow), "hidden");
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute("aria-label")), "Close");
    const box = await dlg.boundingBox();
    assert.ok(box.width <= 800 && box.height <= 0.9 * 900 + 1, `size ${box.width}x${box.height}`);
    await page.getByLabel("Your full name").fill("Persistence check");
    await page.keyboard.press("Escape");
    assert.equal(await dlg.evaluate((d) => d.open), false, "Escape closes, even from inside the form");
    // The dialog's close event (which unlocks scrolling) fires just after it closes.
    await page.waitForFunction(() => getComputedStyle(document.documentElement).overflow === "visible", null, { timeout: 2000 });
    assert.equal(await page.evaluate(() => document.activeElement.textContent), "Request a Free GEO Audit");
    await btn.click();
    assert.equal(await page.getByLabel("Your full name").inputValue(), "Persistence check", "answers kept between openings");
    await page.mouse.click(10, 450);
    assert.equal(await dlg.evaluate((d) => d.open), false, "click outside closes");
    await page.setViewportSize({ width: 375, height: 812 });
    await btn.click();
    await page.waitForTimeout(400); // let the opening animation finish
    const m = await dlg.boundingBox();
    assert.ok(m.width === 375 && m.height === 812, `mobile ${m.width}x${m.height}`);
    await page.locator(".modal-close").click();
    await page.setViewportSize({ width: 1280, height: 900 });
  });

  await check("GEO audit form: validation, then submission feedback", async () => {
    await page.goto(BASE + "/contact", { waitUntil: "networkidle" });
    await page.locator("main button", { hasText: "Request a Free GEO Audit" }).click();
    const dlg = page.locator("dialog#geo-audit-modal");
    await dlg.getByRole("button", { name: "Get my audit" }).click();
    assert.equal(await dlg.getByText("This question is required.").count(), 7);
    assert.equal(await page.evaluate(() => document.activeElement.id), "gaf-name", "focus moves to the first problem");
    assert.equal(await page.getByLabel("Your full name").getAttribute("aria-invalid"), "true");
    await page.getByLabel("Your full name").fill("Jane Example");
    await page.getByLabel("Your work email").fill("jane@");
    await page.getByLabel("Your company’s name").fill("Example Co");
    await page.getByLabel("Your website").fill("example.com");
    await page.getByLabel("What does your business do?").fill("We sell examples.");
    await dlg.getByRole("checkbox", { name: "Local" }).check();
    await page.getByLabel("Who are your main competitors?").fill("Other Co");
    await dlg.getByRole("button", { name: "Get my audit" }).click();
    assert.equal(await dlg.getByText("Enter a valid email address.").count(), 1);
    await page.getByLabel("Your work email").fill("jane@example.com");
    // Stand in for the server so no real row is written to Notion.
    let sent;
    await page.route("**/api/geo-audit", (r) => {
      sent = JSON.parse(r.request().postData());
      r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' });
    });
    await dlg.getByRole("button", { name: "Get my audit" }).click();
    await dlg.getByText("We got your info! Thank you.").waitFor();
    assert.deepEqual(sent.markets, ["Local"]);
    assert.equal(sent.website, "example.com");
    await page.unroute("**/api/geo-audit");
    await page.locator(".modal-close").click();
  });

  await check("GEO audit API: rejects bad input and spam, and reports a missing Notion key", async () => {
    const post = (body) => page.request.post(BASE + "/api/geo-audit", { data: body });
    const bad = await post({ startedAt: Date.now() - 10000, name: "x" });
    assert.equal(bad.status(), 400);
    assert.ok((await bad.json()).fieldErrors.email);
    const trap = await post({ startedAt: Date.now() - 10000, homepage: "spam" });
    assert.equal(trap.status(), 200, "honeypot answers quietly");
    const full = { name: "A", email: "a@example.com", company: "B", website: "example.com", business: "C", markets: ["Local"], competitors: "D" };
    const tooFast = await post({ ...full, startedAt: Date.now() });
    assert.equal(tooFast.status(), 200, "too-fast submissions answer quietly");
    if (!process.env.NOTION_TOKEN) {
      const res = await post({ ...full, startedAt: Date.now() - 10000 });
      assert.equal(res.status(), 503);
    }
  });

  if (META)
    await check("Meta Pixel: nothing before consent, events after accepting, stops after declining", async () => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const requests = [];
      await ctx.route(/facebook\.(net|com)/, (r) => {
        requests.push(r.request().url());
        r.fulfill({ contentType: "text/javascript", body: "" });
      });
      await ctx.route("**://calendar.app.google/**", (r) => r.abort());
      await ctx.route("**/api/geo-audit", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' }));
      const p = await ctx.newPage();
      p.on("pageerror", (e) => errors.push(e.message));
      const calls = () => p.evaluate(() => (window.fbq ? window.fbq.queue.map((a) => a.slice(0, 2)) : null));
      const bookCall = async () => {
        const [popup] = await Promise.all([
          p.waitForEvent("popup"),
          p.locator("header").getByRole("link", { name: "Book a Free Call" }).filter({ visible: true }).click(),
        ]);
        await popup.close();
      };
      const banner = p.getByRole("region", { name: "Your privacy, your choice." });
      await p.goto(BASE + "/geo-aeo", { waitUntil: "networkidle" });
      await banner.waitFor();
      await bookCall();
      assert.equal(await calls(), null, "pixel must not exist before consent");
      assert.deepEqual(requests, [], "no request to Meta before consent");
      await banner.getByRole("button", { name: "Accept" }).click();
      const start = [["init", META], ["track", "PageView"]];
      assert.deepEqual(await calls(), start);
      await bookCall();
      await p.locator("main button", { hasText: "Request a Free GEO Audit" }).first().click();
      const full = { "Your full name": "A", "Your work email": "a@example.com", "Your company’s name": "B", "Your website": "example.com", "What does your business do?": "C", "Who are your main competitors?": "D" };
      for (const [label, v] of Object.entries(full)) await p.getByLabel(label).fill(v);
      await p.locator("dialog").getByRole("checkbox", { name: "Local" }).check();
      await p.locator("dialog").getByRole("button", { name: "Get my audit" }).click();
      await p.locator("dialog").getByText("We got your info! Thank you.").waitFor();
      const all = [...start, ["track", "Contact"], ["trackCustom", "GeoAuditRequestClick"], ["track", "Lead"]];
      assert.deepEqual(await calls(), all);
      assert.deepEqual(requests, ["https://connect.facebook.net/en_US/fbevents.js"]);
      await p.reload({ waitUntil: "networkidle" });
      assert.deepEqual(await calls(), start, "an acceptance is restored on return");
      await p.evaluate(() => (document.cookie = "_fbp=fb.1.1.1; path=/"));
      await p.locator("footer").getByRole("button", { name: "Cookie settings" }).click();
      const reloaded = LINKEDIN ? p.waitForEvent("load") : null;
      await banner.getByRole("button", { name: "Decline" }).click();
      await reloaded;
      await p.waitForLoadState("networkidle");
      await bookCall();
      // The LinkedIn tag cannot be switched off in place, so with it the page reloads and the pixel is gone.
      assert.deepEqual(await calls(), LINKEDIN ? null : [...start, ["consent", "revoke"]], "no events after declining");
      assert.ok(!(await p.evaluate(() => document.cookie)).includes("_fbp="), "declining removes Meta cookies");
      requests.length = 0;
      await p.reload({ waitUntil: "networkidle" });
      assert.deepEqual(requests, [], "declined visitors never load the pixel");
      await ctx.close();
    });

  if (LINKEDIN)
    await check("LinkedIn Insight Tag: nothing before consent, page views after accepting, removed after declining", async () => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
      const requests = [];
      await ctx.route(/licdn\.com|ads\.linkedin\.com/, (r) => {
        requests.push(r.request().url());
        r.fulfill({ contentType: "text/javascript", body: "" });
      });
      await ctx.route(/facebook\.(net|com)/, (r) => r.fulfill({ contentType: "text/javascript", body: "" }));
      const p = await ctx.newPage();
      p.on("pageerror", (e) => errors.push(e.message));
      const state = () => p.evaluate(() => (window.lintrk ? [window._linkedin_partner_id, window._linkedin_data_partner_ids, window.lintrk.q.length] : null));
      const banner = p.getByRole("region", { name: "Your privacy, your choice." });
      await p.goto(BASE + "/", { waitUntil: "networkidle" });
      await banner.waitFor();
      assert.equal(await state(), null, "tag must not exist before consent");
      assert.deepEqual(requests, [], "no request to LinkedIn before consent");
      await banner.getByRole("button", { name: "Accept" }).click();
      assert.deepEqual(await state(), [LINKEDIN, [LINKEDIN], 0]);
      await p.locator("header").getByRole("link", { name: "Paid Media" }).first().click();
      await p.waitForURL("**/paid-media");
      await p.waitForFunction(() => window.lintrk.q.length === 1);
      assert.deepEqual(requests, ["https://snap.licdn.com/li.lms-analytics/insight.min.js"]);
      await p.evaluate(() => {
        document.cookie = "li_fat_id=1; path=/";
        localStorage.setItem("li_adsId", "1");
      });
      await p.locator("footer").getByRole("button", { name: "Cookie settings" }).click();
      requests.length = 0;
      const reloaded = p.waitForEvent("load");
      await banner.getByRole("button", { name: "Decline" }).click();
      await reloaded;
      await p.waitForLoadState("networkidle");
      assert.equal(await state(), null, "tag is gone after declining");
      assert.equal(await banner.count(), 0, "the declined choice is kept");
      assert.deepEqual(requests, [], "declined visitors never load the tag");
      assert.ok(!(await p.evaluate(() => document.cookie + Object.keys(localStorage))).includes("li_"), "declining removes LinkedIn data");
      await ctx.close();
    });

  await check("analytics: button clicks and form submission are recorded", async () => {
    await page.context().route("**://calendar.app.google/**", (r) => r.abort());
    await page.goto(BASE + "/geo-aeo", { waitUntil: "networkidle" });
    assert.equal(await page.locator('script[src*="googletagmanager"]').count(), GA ? 1 : 0, "GA script only with a Measurement ID");
    const events = () =>
      page.evaluate(() => (window.dataLayer || []).filter((a) => a[0] === "event").map((a) => [a[1], a[2].button_location || a[2].form_name]));
    const [popup] = await Promise.all([
      page.waitForEvent("popup"),
      page.locator("header").getByRole("link", { name: "Book a Free Call" }).filter({ visible: true }).click(),
    ]);
    await popup.close();
    await page.locator("#hero-title").scrollIntoViewIfNeeded();
    await page.locator("main button", { hasText: "Request a Free GEO Audit" }).first().click();
    await page.locator(".modal-close").click();
    assert.deepEqual(await events(), [["book_call_click", "navigation"], ["geo_audit_request_click", "hero"]]);
    await page.route("**/api/geo-audit", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' }));
    await page.locator("main button", { hasText: "Request a Free GEO Audit" }).first().click();
    const full = { "Your full name": "A", "Your work email": "a@example.com", "Your company’s name": "B", "Your website": "example.com", "What does your business do?": "C", "Who are your main competitors?": "D" };
    for (const [label, v] of Object.entries(full)) await page.getByLabel(label).fill(v);
    await page.locator("dialog").getByRole("checkbox", { name: "Local" }).check();
    await page.locator("dialog").getByRole("button", { name: "Get my audit" }).click();
    await page.locator("dialog").getByText("We got your info! Thank you.").waitFor();
    assert.deepEqual((await events()).at(-1), ["generate_lead", "geo_audit"]);
    await page.unroute("**/api/geo-audit");
    await page.context().unroute("**://calendar.app.google/**");
  });

  await check("GEO & AEO page: former home content first, then services, pricing, FAQ and closing", async () => {
    await page.goto(BASE + "/geo-aeo", { waitUntil: "networkidle" });
    const h2 = (await page.locator("main h2").allInnerTexts()).map((t) => t.trim());
    const expected = [
      "What is AI visibility worth to your business?",
      "What the data shows.",
      "AI recommendations are not random.",
      "How we can help.",
      "Learn it.",
      "Get guidance.",
      "Leave it to us.",
      "Same objective. Different division of labor.",
      "Pricing.",
    ];
    assert.deepEqual(h2.slice(0, expected.length), expected);
    assert.equal(h2.at(-1), "Not sure where you stand?");
    assert.ok(h2.includes("Frequently asked questions."), "FAQ present");
    const text = await page.locator("#pricing").innerText();
    assert.ok(text.includes("$750"), "pricing section shows prices");
    assert.equal(await page.locator('nav[aria-label="Services on this page"]').count(), 0, "duplicate overview removed");
  });

  await check("old Services and Pricing addresses redirect to GEO & AEO", async () => {
    if (/vercel\.app|alephiclabs\.ai/.test(BASE) || process.env.E2E_SKIP_REDIRECTS) return;
    const r1 = await page.request.get(BASE + "/services", { maxRedirects: 0 });
    assert.equal(r1.status(), 308);
    assert.equal(r1.headers().location, "/geo-aeo");
    const r2 = await page.request.get(BASE + "/pricing", { maxRedirects: 0 });
    assert.equal(r2.status(), 308);
    assert.equal(r2.headers().location, "/geo-aeo#pricing");
  });

  await check("Paid Media and AI Agents pages: call CTA only, charts and diagrams present", async () => {
    for (const path of ["/paid-media", "/ai-agents"]) {
      await page.goto(BASE + path, { waitUntil: "networkidle" });
      assert.equal(await page.getByText("Request a Free GEO Audit").count(), 0, `${path} must not offer the GEO audit`);
      assert.ok((await page.locator("main a", { hasText: /^Book a Free Call$/ }).count()) >= 3, `${path} call CTAs`);
      assert.ok((await page.locator("main figure").count()) >= 2, `${path} diagrams`);
      assert.ok((await page.locator('main [role="img"]').count()) >= 1, `${path} charts`);
      const closing = page.locator('section[aria-labelledby="closing-title"]');
      assert.equal(await closing.locator("a, button").count(), 1, `${path} closing panel has one CTA`);
      const h = await page.evaluate(() => document.body.scrollHeight);
      for (let y = 0; y < h; y += 400) {
        await page.mouse.wheel(0, 400);
        await page.waitForTimeout(60);
      }
      await page.waitForTimeout(900);
      const hidden = await page.evaluate(() => [...document.querySelectorAll("[data-reveal], .bar-anim")].filter((e) => !e.classList.contains("is-in")).length);
      assert.equal(hidden, 0, `${path} has content stuck hidden`);
    }
  });

  await check("home page covers all three services", async () => {
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    assert.equal(await page.locator("h1").innerText(), "Grow with evidence.\nNot guesswork.");
    const ids = await page.locator("main section h2").allInnerTexts();
    const idx = (t) => ids.findIndex((x) => x.startsWith(t));
    const seq = ["Three ways we help you grow", "Evidence first", "We practice what we preach", "Not sure where to start"].map(idx);
    assert.ok(seq.every((v, i) => v >= 0 && (i === 0 || v > seq[i - 1])), `order ${seq} in ${ids}`);
    const links = await page.locator("#services a").evaluateAll((a) => a.map((x) => x.getAttribute("href")));
    assert.deepEqual(links, ["/geo-aeo", "/paid-media", "/ai-agents"]);
    assert.equal(await page.getByRole("button", { name: "Request a Free GEO Audit" }).count(), 0);
    assert.ok((await page.locator("figure").count()) >= 2, "home diagrams");
    assert.ok(!(await page.locator("main").innerText()).includes("SMBs to Google"), "no Google client claim on home");
    await page.goto(BASE + "/ai-agents", { waitUntil: "networkidle" });
    assert.ok(!(await page.locator("main").innerText()).includes("such as Google"), "no Google client claim on AI Agents");
  });

  await check("FAQ bubble answer starts with the new sentence", async () => {
    await page.goto(BASE + "/geo-aeo", { waitUntil: "networkidle" });
    const q = page.getByRole("button", { name: "But people keep saying AI is a bubble. What if they're right?" });
    await q.click();
    const panel = page.locator(`#${await q.getAttribute("aria-controls")}`.replace(/:/g, "\\:"));
    assert.ok((await panel.innerText()).trim().startsWith("And what if they aren't? The internet was a bubble, too."));
  });

  await check("FAQ accordion opens one item at a time", async () => {
    await page.goto(BASE + "/geo-aeo", { waitUntil: "networkidle" });
    const q1 = page.getByRole("button", { name: "Isn't this just SEO with a different name?" });
    const q2 = page.getByRole("button", { name: "I already have an SEO agency." });
    assert.equal(await q1.getAttribute("aria-expanded"), "false");
    await q1.click();
    assert.equal(await q1.getAttribute("aria-expanded"), "true");
    await q2.click();
    assert.equal(await q1.getAttribute("aria-expanded"), "false");
    assert.equal(await q2.getAttribute("aria-expanded"), "true");
  });

  await check("cost breakdown disclosure", async () => {
    await page.locator("summary", { hasText: "How we calculated it" }).click();
    assert.ok(await page.getByRole("cell", { name: "$113,159" }).isVisible());
  });

  await check("consulting diagram keyboard navigation", async () => {
    await page.goto(BASE + "/geo-aeo", { waitUntil: "networkidle" });
    const first = page.getByRole("tab", { name: "AI Visibility" });
    assert.equal(await first.getAttribute("aria-selected"), "true");
    await first.focus();
    await page.keyboard.press("ArrowDown");
    const second = page.getByRole("tab", { name: "Technical Optimization" });
    assert.equal(await second.getAttribute("aria-selected"), "true");
    assert.ok(await page.getByText("Website architecture, structured data, crawlability").first().isVisible());
    await page.getByRole("tab", { name: "Measurement" }).click();
    assert.ok(await page.getByText("Meaningful KPIs, visibility tracking").first().isVisible());
  });

  await check("market evidence source links", async () => {
    await page.goto(BASE + "/geo-aeo", { waitUntil: "networkidle" });
    const hrefs = await page.locator('a:has-text("Source:")').evaluateAll((a) => a.map((x) => x.href));
    assert.equal(hrefs.length, 4);
  });

  await check("mobile menu opens and lists six links", async () => {
    const m = await browser.newPage({ viewport: { width: 375, height: 800 } });
    await m.goto(BASE + "/about", { waitUntil: "networkidle" });
    await m.getByRole("button", { name: "Open menu" }).click();
    assert.deepEqual(await m.locator("#mobile-menu a").allInnerTexts(), ["Home", "About Us", "GEO & AEO", "Paid Media", "AI Agents", "Contact"]);
    await m.locator("#mobile-menu a", { hasText: "AI Agents" }).click();
    await m.waitForURL("**/ai-agents");
    assert.ok(await m.locator("#mobile-menu").isHidden());
    await m.close();
  });

  await check("no uncaught page errors", async () => assert.deepEqual(errors, []));
  console.log(`\n${passed} checks passed`);
  await browser.close();
})();
