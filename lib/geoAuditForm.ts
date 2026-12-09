/**
 * The "Request a Free GEO Audit" form: questions, order, answer types and
 * required flags mirror the original Notion form. Submissions are written to the
 * "Free GEO Audit Requests (Website)" Notion database, whose property names
 * match each question's `property`.
 */

export const geoAuditForm = {
  title: "Get Your GEO Audit. It’s on the house!",
  submitLabel: "Get my audit",
  thanksTitle: "We got your info! Thank you.",
  thanksBody:
    "We received your submission. Our team will be preparing the report and contacting you as soon as possible.",
} as const;

export type FieldKind = "short" | "email" | "url" | "long" | "multi";

export type Field = {
  key: string;
  /** Question text, also the Notion property name. */
  property: string;
  kind: FieldKind;
  required: boolean;
  description?: string;
  options?: readonly string[];
};

export const fields: readonly Field[] = [
  { key: "name", property: "Your full name", kind: "short", required: true },
  { key: "email", property: "Your work email", kind: "email", required: true },
  { key: "company", property: "Your company’s name", kind: "short", required: true },
  { key: "website", property: "Your website", kind: "url", required: true },
  { key: "business", property: "What does your business do?", kind: "long", required: true },
  {
    key: "markets",
    property: "Where do you serve your customers?",
    kind: "multi",
    required: true,
    description: "(Select as many as you like)",
    options: ["Local", "Nationwide", "International"],
  },
  {
    key: "location",
    property: "If you selected “Local” or “Nationwide”, please specify the country/region/city.",
    kind: "long",
    required: false,
  },
  { key: "competitors", property: "Who are your main competitors?", kind: "long", required: true },
  {
    key: "notes",
    property: "We’ll take it from there. Anything else we should know about?",
    kind: "long",
    required: false,
  },
];

export type Values = Record<string, string | string[]>;

export const emptyValues = (): Values =>
  Object.fromEntries(fields.map((f) => [f.key, f.kind === "multi" ? [] : ""]));

/** Notion accepts at most 2,000 characters in one text value. */
export const maxLength = (kind: FieldKind) => (kind === "long" ? 2000 : 200);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Accepts "example.com" as well as full addresses; returns a full https URL or null. */
export function normalizeUrl(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (!/^https?:$/.test(url.protocol) || !/^[^.\s]+(\.[^.\s]+)+$/.test(url.hostname)) return null;
    return url.pathname === "/" && !url.search && !url.hash ? url.origin : url.toString();
  } catch {
    return null;
  }
}

/** Returns an error message per invalid field (empty object when valid). */
export function validate(values: Values): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const f of fields) {
    const v = values[f.key];
    if (f.kind === "multi") {
      const picked = Array.isArray(v) ? v : [];
      if (f.required && picked.length === 0) errors[f.key] = "This question is required.";
      else if (picked.some((o) => !f.options?.includes(o))) errors[f.key] = "Choose from the listed options.";
      continue;
    }
    const text = typeof v === "string" ? v.trim() : "";
    if (!text) {
      if (f.required) errors[f.key] = "This question is required.";
      continue;
    }
    if (text.length > maxLength(f.kind)) errors[f.key] = `Please keep this under ${maxLength(f.kind)} characters.`;
    else if (f.kind === "email" && !EMAIL.test(text)) errors[f.key] = "Enter a valid email address.";
    else if (f.kind === "url" && !normalizeUrl(text)) errors[f.key] = "Enter a valid website address.";
  }
  return errors;
}

const richText = (content: string) => ({ rich_text: content ? [{ text: { content } }] : [] });

/** Converts validated answers into Notion page properties. */
export function toNotionProperties(values: Values) {
  const props: Record<string, unknown> = {};
  for (const f of fields) {
    const v = values[f.key];
    const text = typeof v === "string" ? v.trim() : "";
    switch (f.kind) {
      case "multi":
        props[f.property] = { multi_select: (v as string[]).map((name) => ({ name })) };
        break;
      case "email":
        props[f.property] = { email: text || null };
        break;
      case "url":
        props[f.property] = { url: normalizeUrl(text) };
        break;
      default:
        props[f.property] = f.key === "name" ? { title: [{ text: { content: text } }] } : richText(text);
    }
  }
  return props;
}
