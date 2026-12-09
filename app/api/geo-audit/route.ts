import { NextResponse } from "next/server";
import { emptyValues, fields, toNotionProperties, validate, type Values } from "@/lib/geoAuditForm";

/**
 * Receives "Request a Free GEO Audit" submissions and adds them to the
 * "Free GEO Audit Requests (Website)" Notion database.
 *
 * Needs, on the server only (never exposed to the browser):
 * - NOTION_TOKEN: the secret of a Notion integration that has access to the database.
 * - NOTION_GEO_AUDIT_DATABASE_ID (optional): overrides the database below.
 */
const DATABASE_ID = process.env.NOTION_GEO_AUDIT_DATABASE_ID || "431c6ec935b78105afc1d83c44d6c702";
const MIN_FILL_MS = 3000; // faster than any person fills nine questions
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const recent = new Map<string, number[]>(); // best-effort, per server instance

export const dynamic = "force-dynamic";

const fail = (status: number, error: string, fieldErrors?: Record<string, string>) =>
  NextResponse.json({ ok: false, error, fieldErrors }, { status });

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail(400, "Invalid request.");
  }

  // Spam guards: a hidden field people never see, and a minimum time to fill the form.
  // Bots get a normal-looking success so they don't learn to adapt.
  const startedAt = Number(body.startedAt);
  if (body.homepage || !Number.isFinite(startedAt) || Date.now() - startedAt < MIN_FILL_MS) {
    return NextResponse.json({ ok: true });
  }

  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  const now = Date.now();
  const hits = (recent.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (hits.length >= MAX_PER_WINDOW) return fail(429, "Too many submissions. Please try again later.");

  const values: Values = emptyValues();
  for (const f of fields) {
    const v = body[f.key];
    if (f.kind === "multi") values[f.key] = Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
    else values[f.key] = typeof v === "string" ? v : "";
  }
  const fieldErrors = validate(values);
  if (Object.keys(fieldErrors).length) return fail(400, "Please check the highlighted answers.", fieldErrors);

  const token = process.env.NOTION_TOKEN;
  if (!token) {
    console.error("[geo-audit] NOTION_TOKEN is not set; submission not saved.");
    return fail(503, "The form isn't accepting submissions right now.");
  }

  try {
    const res = await fetch("https://api.notion.com/v1/pages", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Notion-Version": "2022-06-28",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ parent: { database_id: DATABASE_ID }, properties: toNotionProperties(values) }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      console.error("[geo-audit] Notion API error", res.status, (await res.text()).slice(0, 500));
      return fail(502, "Something went wrong while sending your answers.");
    }
  } catch (err) {
    console.error("[geo-audit] Notion API request failed", err);
    return fail(502, "Something went wrong while sending your answers.");
  }

  recent.set(ip, [...hits, now]);
  return NextResponse.json({ ok: true });
}
