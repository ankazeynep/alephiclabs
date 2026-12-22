"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { track } from "@/lib/analytics";
import { emptyValues, fields, geoAuditForm, maxLength, validate, type Field, type Values } from "@/lib/geoAuditForm";

/** The claude.ai preview build has no server, so it cannot send answers. */
const previewHost = process.env.NEXT_PUBLIC_PREVIEW_HOST === "1";

type Status = "idle" | "sending" | "sent" | "error";

export default function GeoAuditForm({ titleId, onClose }: { titleId: string; onClose: () => void }) {
  const [values, setValues] = useState<Values>(emptyValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const startedAt = useRef(Date.now());
  const form = useRef<HTMLFormElement>(null);
  const thanks = useRef<HTMLHeadingElement>(null);

  const set = (key: string, v: string | string[]) => {
    setValues((s) => ({ ...s, [key]: v }));
    if (errors[key])
      setErrors((errs) => {
        const next = { ...errs };
        delete next[key];
        return next;
      });
  };

  const focusFirstError = (errs: Record<string, string>) => {
    const first = fields.find((f) => errs[f.key]);
    if (first) form.current?.querySelector<HTMLElement>(`[data-field="${first.key}"]`)?.focus();
  };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;
    const errs = validate(values);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setStatus("idle");
      setMessage("");
      focusFirstError(errs);
      return;
    }
    if (previewHost) {
      setStatus("error");
      setMessage("Submissions are turned off in this preview. On the live website, this sends your answers to our team.");
      return;
    }
    setStatus("sending");
    setMessage("");
    try {
      const homepage = (form.current?.elements.namedItem("homepage") as HTMLInputElement | null)?.value || "";
      const res = await fetch("/api/geo-audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, homepage, startedAt: startedAt.current }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setStatus("sent");
        track("generate_lead", { form_name: "geo_audit" });
        requestAnimationFrame(() => thanks.current?.focus());
        return;
      }
      if (data.fieldErrors) {
        setErrors(data.fieldErrors);
        focusFirstError(data.fieldErrors);
      }
      setStatus("error");
      setMessage(data.error || "Something went wrong while sending your answers.");
    } catch {
      setStatus("error");
      setMessage("Something went wrong while sending your answers. Please check your connection and try again.");
    }
  }

  if (status === "sent") {
    return (
      <div className="gaf gaf-thanks">
        <h2 id={titleId} ref={thanks} tabIndex={-1} className="gaf-title outline-none">
          {geoAuditForm.thanksTitle}
        </h2>
        <p className="gaf-text">{geoAuditForm.thanksBody}</p>
        <button type="button" className="btn btn-secondary mt-8 cursor-pointer" onClick={onClose}>
          Close
        </button>
      </div>
    );
  }

  return (
    <form ref={form} className="gaf" noValidate onSubmit={submit} aria-labelledby={titleId}>
      <h2 id={titleId} className="gaf-title">
        {geoAuditForm.title}
      </h2>

      {fields.map((f) => (
        <Question key={f.key} field={f} value={values[f.key]} error={errors[f.key]} onChange={(v) => set(f.key, v)} />
      ))}

      {/* Spam trap: hidden from people and assistive technology. */}
      <div className="gaf-trap" aria-hidden="true">
        <label>
          Homepage
          <input type="text" name="homepage" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="gaf-actions">
        <button
          type="submit"
          className="btn btn-primary w-full cursor-pointer xs:w-auto"
          disabled={status === "sending"}
        >
          {status === "sending" ? "Sending…" : geoAuditForm.submitLabel}
        </button>
        <p className="gaf-note">
          We use your answers to prepare your audit and contact you about it. See our{" "}
          <Link href="/privacy" target="_blank" rel="noopener noreferrer" className="text-link">
            Privacy Policy
            <span className="sr-only"> (opens in a new tab)</span>
          </Link>
          .
        </p>
        <p className="gaf-status" role="status" aria-live="polite">
          {status === "sending" ? "Sending your answers…" : status === "error" ? message : ""}
        </p>
      </div>
    </form>
  );
}

function Question({
  field: f,
  value,
  error,
  onChange,
}: {
  field: Field;
  value: string | string[];
  error?: string;
  onChange: (v: string | string[]) => void;
}) {
  const id = `gaf-${f.key}`;
  const describedBy = [f.description ? `${id}-desc` : "", error ? `${id}-err` : ""].filter(Boolean).join(" ") || undefined;
  const label = (
    <>
      {f.property}
      {f.required && (
        <span className="gaf-req" aria-hidden="true">
          *
        </span>
      )}
    </>
  );
  const errorLine = error && (
    <p id={`${id}-err`} className="gaf-error">
      {error}
    </p>
  );

  if (f.kind === "multi") {
    const picked = value as string[];
    return (
      <fieldset className="gaf-q" aria-describedby={describedBy} aria-invalid={error ? true : undefined}>
        <legend className="gaf-label">
          {label}
          {f.required && <span className="sr-only"> (required)</span>}
        </legend>
        {f.description && (
          <p id={`${id}-desc`} className="gaf-desc">
            {f.description}
          </p>
        )}
        <div className="gaf-options">
          {f.options!.map((o, i) => (
            <label key={o} className="gaf-option">
              <input
                type="checkbox"
                data-field={i === 0 ? f.key : undefined}
                checked={picked.includes(o)}
                onChange={(e) => onChange(e.target.checked ? [...picked, o] : picked.filter((x) => x !== o))}
              />
              <span>{o}</span>
            </label>
          ))}
        </div>
        {errorLine}
      </fieldset>
    );
  }

  const common = {
    id,
    name: f.key,
    "data-field": f.key,
    value: value as string,
    maxLength: maxLength(f.kind),
    placeholder: "Your answer",
    required: f.required,
    "aria-required": f.required,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    className: "gaf-input",
  } as const;

  return (
    <div className="gaf-q">
      <label htmlFor={id} className="gaf-label">
        {label}
      </label>
      {f.kind === "long" ? (
        <textarea {...common} rows={3} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input
          {...common}
          type={f.kind === "email" ? "email" : f.kind === "url" ? "url" : "text"}
          inputMode={f.kind === "email" ? "email" : f.kind === "url" ? "url" : undefined}
          autoComplete={
            f.key === "name" ? "name" : f.key === "email" ? "email" : f.key === "company" ? "organization" : f.key === "website" ? "url" : "off"
          }
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {errorLine}
    </div>
  );
}
