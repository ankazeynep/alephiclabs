"use client";

import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import DiagramCanvas, { type EdgeSpec } from "./DiagramCanvas";
import Accordion from "@/components/ui/Accordion";
import { consultingAreas } from "@/lib/services";

const left = consultingAreas.slice(0, 3);
const right = consultingAreas.slice(3);

export default function ConsultingExpertiseDiagram() {
  const [selected, setSelected] = useState<string>(consultingAreas[0].id);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const edges: EdgeSpec[] = consultingAreas.map((a, i) => ({
    id: `c-${a.id}`,
    from: "hub",
    to: a.id,
    fromSide: i < 3 ? "left" : "right",
    toSide: i < 3 ? "right" : "left",
    active: a.id === selected,
  }));

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const n = consultingAreas.length;
    let next = -1;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") next = (index + 1) % n;
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = (index - 1 + n) % n;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    if (next < 0) return;
    e.preventDefault();
    setSelected(consultingAreas[next].id);
    tabs.current[next]?.focus();
  };

  const node = (a: (typeof consultingAreas)[number], index: number) => {
    const isSel = a.id === selected;
    return (
      <button
        key={a.id}
        ref={(el) => {
          tabs.current[index] = el;
        }}
        type="button"
        role="tab"
        id={`tab-${a.id}`}
        data-node={a.id}
        aria-selected={isSel}
        aria-controls={`panel-${a.id}`}
        tabIndex={isSel ? 0 : -1}
        onClick={() => setSelected(a.id)}
        onKeyDown={(e) => onKey(e, index)}
        className={`d-node flex min-h-11 w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-[13px] font-medium leading-[1.3] transition-colors duration-200 ${
          isSel ? "!border-fg text-fg" : "text-fg-2 hover:border-[#4a4a4a] hover:text-fg"
        }`}
      >
        {a.title}
        {isSel && <span className="accent-dot" aria-hidden="true" />}
      </button>
    );
  };

  return (
    <>
      {/* Tablet and desktop: interactive hub-and-spoke diagram */}
      <div className="hidden md:block">
        <div className="panel-illustration tech-grid mx-auto flex w-full max-w-[600px] flex-col justify-center px-6 py-8 lg:min-h-[380px]">
          <DiagramCanvas edges={edges}>
            <div
              role="tablist"
              aria-label="Consulting areas"
              aria-orientation="vertical"
              className="grid grid-cols-[minmax(0,1fr)_112px_minmax(0,1fr)] items-center gap-x-9"
            >
              <div className="flex flex-col gap-[26px]">{left.map((a, i) => node(a, i))}</div>
              <div
                data-node="hub"
                className="hero-ai !h-[64px] !w-[112px] text-center text-[13px] font-semibold leading-[1.25] text-fg"
              >
                GEO
                <br />
                Strategy
              </div>
              <div className="flex flex-col gap-[26px]">{right.map((a, i) => node(a, i + 3))}</div>
            </div>
          </DiagramCanvas>
        </div>
        <div className="mx-auto mt-4 max-w-[600px] rounded-[10px] border border-line bg-surface px-5 py-4">
          {consultingAreas.map((a) => (
            <div
              key={a.id}
              role="tabpanel"
              id={`panel-${a.id}`}
              aria-labelledby={`tab-${a.id}`}
              hidden={a.id !== selected}
              tabIndex={0}
            >
              <p className="d-label flex items-center gap-2 text-fg-muted">
                <span className="accent-dot" aria-hidden="true" />
                {a.title}
              </p>
              <p className="t-support mt-1.5 text-fg-2">{a.detail}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Mobile: six accordion rows */}
      <div className="md:hidden">
        <Accordion
          items={consultingAreas.map((a) => ({ id: a.id, title: a.title, content: <p>{a.detail}</p> }))}
        />
      </div>
    </>
  );
}
