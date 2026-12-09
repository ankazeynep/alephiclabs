import { describe, expect, it } from "vitest";
import { emptyValues, fields, normalizeUrl, toNotionProperties, validate } from "./geoAuditForm";

const complete = () => ({
  ...emptyValues(),
  name: "Jane Example",
  email: "jane@example.com",
  company: "Example Co",
  website: "example.com",
  business: "We sell examples.",
  markets: ["Local", "International"],
  competitors: "Other Co",
});

describe("GEO audit form", () => {
  it("keeps the Notion form's questions, order and required flags", () => {
    expect(fields.map((f) => [f.property, f.kind, f.required])).toEqual([
      ["Your full name", "short", true],
      ["Your work email", "email", true],
      ["Your company’s name", "short", true],
      ["Your website", "url", true],
      ["What does your business do?", "long", true],
      ["Where do you serve your customers?", "multi", true],
      ["If you selected “Local” or “Nationwide”, please specify the country/region/city.", "long", false],
      ["Who are your main competitors?", "long", true],
      ["We’ll take it from there. Anything else we should know about?", "long", false],
    ]);
  });

  it("requires every required question", () => {
    const errors = validate(emptyValues());
    expect(Object.keys(errors).sort()).toEqual(["business", "company", "competitors", "email", "markets", "name", "website"]);
  });

  it("accepts a complete answer set", () => {
    expect(validate(complete())).toEqual({});
  });

  it("checks email, website and options", () => {
    const errors = validate({ ...complete(), email: "jane@", website: "not a site", markets: ["Mars"] });
    expect(Object.keys(errors).sort()).toEqual(["email", "markets", "website"]);
  });

  it("normalizes website addresses", () => {
    expect(normalizeUrl("example.com")).toBe("https://example.com");
    expect(normalizeUrl("http://example.com/about")).toBe("http://example.com/about");
    expect(normalizeUrl("localhost")).toBeNull();
    expect(normalizeUrl("javascript:alert(1)")).toBeNull();
  });

  it("builds Notion properties named after each question", () => {
    const p = toNotionProperties(complete());
    expect(p["Your full name"]).toEqual({ title: [{ text: { content: "Jane Example" } }] });
    expect(p["Your work email"]).toEqual({ email: "jane@example.com" });
    expect(p["Your website"]).toEqual({ url: "https://example.com" });
    expect(p["Where do you serve your customers?"]).toEqual({ multi_select: [{ name: "Local" }, { name: "International" }] });
    expect(p["We’ll take it from there. Anything else we should know about?"]).toEqual({ rich_text: [] });
  });
});
