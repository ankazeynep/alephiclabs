/**
 * Revenue opportunity model. Inputs are entered as people think about them
 * (percentages as 0–100). No intermediate value is rounded.
 */
export type CalculatorInputs = {
  demand: number; // D, monthly search demand
  aiUsage: number; // A, %
  absence: number; // M, %
  inquiryRate: number; // I, %
  closeRate: number; // C, %
  customerValue: number; // V, $
  recoverable: number; // R, %
};

export type ScenarioResult = {
  appearances: number;
  inquiries: number;
  customers: number;
  monthlyRevenue: number;
  annualRevenue: number;
};

export type CalculatorResult = {
  missedAppearances: number;
  theoretical: ScenarioResult;
  recovery: ScenarioResult;
};

export type FieldKey = keyof CalculatorInputs;

export type FieldDef = {
  key: FieldKey;
  label: string;
  helper: string;
  kind: "percent" | "count" | "currency";
  group: "visibility" | "economics";
};

export const defaultInputs: CalculatorInputs = {
  demand: 12000,
  aiUsage: 40,
  absence: 70,
  inquiryRate: 3,
  closeRate: 20,
  customerValue: 2000,
  recoverable: 20,
};

export const fields: FieldDef[] = [
  {
    key: "demand",
    label: "Monthly search demand",
    helper: "Estimated monthly searches relevant to your business.",
    kind: "count",
    group: "visibility",
  },
  {
    key: "aiUsage",
    label: "AI search usage",
    helper: "Estimated share of relevant search demand involving AI tools.",
    kind: "percent",
    group: "visibility",
  },
  {
    key: "absence",
    label: "Your absence from AI answers",
    helper: "Estimated share of relevant AI searches where your business is not mentioned.",
    kind: "percent",
    group: "visibility",
  },
  {
    key: "inquiryRate",
    label: "Inquiry rate",
    helper: "The share of appearances that turn into an inquiry or lead.",
    kind: "percent",
    group: "economics",
  },
  {
    key: "closeRate",
    label: "Close rate",
    helper: "The share of inquiries that become paying customers.",
    kind: "percent",
    group: "economics",
  },
  {
    key: "customerValue",
    label: "Average customer value",
    helper: "Typical revenue you earn from a single customer.",
    kind: "currency",
    group: "economics",
  },
  {
    key: "recoverable",
    label: "Recoverable share of missed appearances",
    helper: "The share of missed appearances you want to model recovering.",
    kind: "percent",
    group: "economics",
  },
];

const finite = (n: number) => (Number.isFinite(n) ? n : 0);

/** Clamp a raw value to the allowed range for its field. */
export function sanitize(kind: FieldDef["kind"], value: number): number {
  const v = Math.max(0, finite(value));
  return kind === "percent" ? Math.min(100, v) : v;
}

export function sanitizeInputs(input: CalculatorInputs): CalculatorInputs {
  const out = { ...input };
  for (const f of fields) out[f.key] = sanitize(f.kind, input[f.key]);
  return out;
}

function scenario(appearances: number, i: number, c: number, v: number): ScenarioResult {
  const inquiries = appearances * i;
  const customers = inquiries * c;
  const monthlyRevenue = customers * v;
  return { appearances, inquiries, customers, monthlyRevenue, annualRevenue: monthlyRevenue * 12 };
}

export function calculate(raw: CalculatorInputs): CalculatorResult {
  const x = sanitizeInputs(raw);
  const D = x.demand;
  const A = x.aiUsage / 100;
  const M = x.absence / 100;
  const I = x.inquiryRate / 100;
  const C = x.closeRate / 100;
  const V = x.customerValue;
  const R = x.recoverable / 100;

  const missedAppearances = D * A * M;
  return {
    missedAppearances,
    theoretical: scenario(missedAppearances, I, C, V),
    recovery: scenario(missedAppearances * R, I, C, V),
  };
}

/* Display helpers: rounding happens only here. */
const fmt = (max: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: max, minimumFractionDigits: 0 });

export const display = {
  count: (n: number) => fmt(0).format(n),
  decimal1: (n: number) => fmt(1).format(n),
  decimal2: (n: number) => fmt(2).format(n),
  currency: (n: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(n),
};
