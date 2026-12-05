"use client";

import { useId } from "react";
import type { FieldDef, FieldKey } from "@/lib/calculator";

type Props = {
  fields: FieldDef[];
  raw: Record<FieldKey, string>;
  values: Record<FieldKey, number>;
  onChange: (key: FieldKey, raw: string) => void;
  onBlur: (key: FieldKey) => void;
};

const groups = [
  { id: "visibility", title: "AI Visibility" },
  { id: "economics", title: "Business Economics" },
] as const;

function validation(f: FieldDef, raw: string): string | null {
  if (raw.trim() === "") return "Enter a number.";
  const n = Number(raw);
  if (!Number.isFinite(n)) return "Enter a number.";
  if (f.kind === "percent" && (n < 0 || n > 100)) return "Enter a value between 0 and 100.";
  if (n < 0) return "Enter a value of 0 or more.";
  return null;
}

function Field({
  f,
  raw,
  value,
  onChange,
  onBlur,
}: {
  f: FieldDef;
  raw: string;
  value: number;
  onChange: Props["onChange"];
  onBlur: Props["onBlur"];
}) {
  const id = useId();
  const labelId = `${id}-label`;
  const helpId = `${id}-help`;
  const errId = `${id}-err`;
  const error = validation(f, raw);
  const percent = f.kind === "percent";

  return (
    <div>
      <label id={labelId} htmlFor={`${id}-input`} className="block text-[13px] font-semibold leading-[1.4] text-fg">
        {f.label}
      </label>
      <p id={helpId} className="t-caption mt-1 text-fg-muted">
        {f.helper}
      </p>
      <div className="mt-2.5 flex items-center gap-4">
        <div className="relative w-[124px] flex-none">
          {f.kind === "currency" && (
            <span className="t-label pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-fg-muted">
              $
            </span>
          )}
          <input
            id={`${id}-input`}
            type="number"
            inputMode="decimal"
            min={0}
            max={percent ? 100 : undefined}
            step={percent ? 1 : f.kind === "currency" ? 50 : 100}
            value={raw}
            onChange={(e) => onChange(f.key, e.target.value)}
            onBlur={() => onBlur(f.key)}
            aria-describedby={`${helpId}${error ? ` ${errId}` : ""}`}
            aria-invalid={error ? true : undefined}
            className={`calc-input ${f.kind === "currency" ? "pl-7" : "pl-3"} ${percent ? "pr-8" : "pr-3"}`}
          />
          {percent && (
            <span className="t-label pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[13px] text-fg-muted">
              %
            </span>
          )}
        </div>
        {percent && (
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(value)}
            onChange={(e) => onChange(f.key, e.target.value)}
            aria-labelledby={labelId}
            aria-valuetext={`${Math.round(value)}%`}
            className="calc-range min-w-0 flex-1"
          />
        )}
      </div>
      {error && (
        <p id={errId} className="t-caption mt-1.5 text-fg" role="status">
          {error}
        </p>
      )}
    </div>
  );
}

export default function CalculatorInputs({ fields, raw, values, onChange, onBlur }: Props) {
  return (
    <div className="space-y-8">
      {groups.map((g) => (
        <fieldset key={g.id} className="min-w-0">
          <legend className="eyebrow mb-5 uppercase">{g.title}</legend>
          <div className="space-y-6">
            {fields
              .filter((f) => f.group === g.id)
              .map((f) => (
                <Field key={f.key} f={f} raw={raw[f.key]} value={values[f.key]} onChange={onChange} onBlur={onBlur} />
              ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
