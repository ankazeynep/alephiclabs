import { describe, expect, it } from "vitest";
import { CONSENT_KEY, consentDefaultsScript, consentState } from "./consent";

describe("cookie consent", () => {
  it("covers all four Consent Mode v2 types", () => {
    expect(consentState("denied")).toEqual({
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
  });

  it("defaults to denied and restores only a saved acceptance", () => {
    const script = consentDefaultsScript();
    expect(script.indexOf("'consent','default'")).toBeLessThan(script.indexOf("'consent','update'"));
    expect(script).toContain('"analytics_storage":"denied"');
    expect(script).toContain(`localStorage.getItem('${CONSENT_KEY}')==='granted'`);
    expect(() => new Function(script)).not.toThrow();
  });
});
