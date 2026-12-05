import { describe, expect, it } from "vitest";
import { calculate, defaultInputs, display, sanitize } from "./calculator";

describe("revenue opportunity calculator", () => {
  const r = calculate(defaultInputs);

  it("computes missed appearances from defaults", () => {
    expect(r.missedAppearances).toBeCloseTo(3360, 9);
    expect(display.count(r.missedAppearances)).toBe("3,360");
  });

  it("computes the theoretical maximum (scenario A)", () => {
    expect(r.theoretical.appearances).toBeCloseTo(3360, 9);
    expect(r.theoretical.inquiries).toBeCloseTo(100.8, 9);
    expect(r.theoretical.customers).toBeCloseTo(20.16, 9);
    expect(r.theoretical.monthlyRevenue).toBeCloseTo(40320, 6);
    expect(r.theoretical.annualRevenue).toBeCloseTo(483840, 6);
    expect(display.currency(r.theoretical.annualRevenue)).toBe("$483,840");
  });

  it("computes the recovery scenario (scenario B)", () => {
    expect(r.recovery.appearances).toBeCloseTo(672, 9);
    expect(r.recovery.inquiries).toBeCloseTo(20.16, 9);
    expect(r.recovery.customers).toBeCloseTo(4.032, 9);
    expect(r.recovery.monthlyRevenue).toBeCloseTo(8064, 6);
    expect(r.recovery.annualRevenue).toBeCloseTo(96768, 6);
    expect(display.currency(r.recovery.monthlyRevenue)).toBe("$8,064");
  });

  it("handles zero values without errors", () => {
    const z = calculate({ ...defaultInputs, demand: 0 });
    expect(z.missedAppearances).toBe(0);
    expect(z.theoretical.annualRevenue).toBe(0);
    expect(z.recovery.annualRevenue).toBe(0);
    const allZero = calculate({
      demand: 0, aiUsage: 0, absence: 0, inquiryRate: 0, closeRate: 0, customerValue: 0, recoverable: 0,
    });
    expect(Object.values(allZero.recovery).every((v) => v === 0)).toBe(true);
  });

  it("clamps percentages to 0–100 and other inputs to non-negative", () => {
    expect(sanitize("percent", 140)).toBe(100);
    expect(sanitize("percent", -5)).toBe(0);
    expect(sanitize("count", -10)).toBe(0);
    expect(sanitize("currency", Number.NaN)).toBe(0);
    const over = calculate({ ...defaultInputs, aiUsage: 250, recoverable: 500 });
    expect(over.missedAppearances).toBeCloseTo(12000 * 1 * 0.7, 9);
    expect(over.recovery.appearances).toBeCloseTo(over.missedAppearances, 9);
  });

  it("keeps the recovery scenario proportional to the maximum", () => {
    const ratio = r.recovery.annualRevenue / r.theoretical.annualRevenue;
    expect(ratio).toBeCloseTo(defaultInputs.recoverable / 100, 12);
  });
});
