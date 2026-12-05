"use client";

import { useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import CalculatorInputs from "./CalculatorInputs";
import CalculatorResults from "./CalculatorResults";
import {
  calculate,
  defaultInputs,
  fields,
  sanitize,
  type CalculatorInputs as Inputs,
  type FieldKey,
} from "@/lib/calculator";

const toRaw = (inputs: Inputs) =>
  Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, String(v)])) as Record<FieldKey, string>;

const kindOf = Object.fromEntries(fields.map((f) => [f.key, f.kind])) as Record<FieldKey, (typeof fields)[number]["kind"]>;

export default function RevenueCalculator() {
  const [raw, setRaw] = useState<Record<FieldKey, string>>(() => toRaw(defaultInputs));

  const values = useMemo(() => {
    const out = {} as Inputs;
    for (const f of fields) {
      const n = raw[f.key].trim() === "" ? 0 : Number(raw[f.key]);
      out[f.key] = sanitize(f.kind, n);
    }
    return out;
  }, [raw]);

  const result = useMemo(() => calculate(values), [values]);

  const onChange = (key: FieldKey, value: string) => setRaw((r) => ({ ...r, [key]: value }));
  const onBlur = (key: FieldKey) =>
    setRaw((r) => {
      const n = r[key].trim() === "" ? 0 : Number(r[key]);
      return { ...r, [key]: String(sanitize(kindOf[key], n)) };
    });

  return (
    <div>
      <div className="overflow-hidden rounded-[12px] border border-line lg:grid lg:grid-cols-[45fr_55fr]">
        <form
          className="bg-surface p-5 sm:p-7"
          aria-label="Revenue opportunity assumptions"
          onSubmit={(e) => e.preventDefault()}
        >
          <CalculatorInputs fields={fields} raw={raw} values={values} onChange={onChange} onBlur={onBlur} />
          <button
            type="button"
            onClick={() => setRaw(toRaw(defaultInputs))}
            className="hover-underline mt-8 inline-flex min-h-11 items-center gap-2 text-[13px] font-medium text-fg-2 hover:text-fg"
          >
            <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
            Reset assumptions
          </button>
        </form>
        <div className="border-t border-line bg-bg-2 p-5 sm:p-7 lg:border-l lg:border-t-0">
          <CalculatorResults result={result} />
        </div>
      </div>
      <p className="t-caption mt-4 max-w-[760px] text-fg-muted">
        These are illustrative scenarios based on your assumptions, not revenue forecasts. Search demand does not
        translate directly into unique customers, and AI visibility does not guarantee traffic, inquiries or sales.
      </p>
    </div>
  );
}
