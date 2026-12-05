"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

/**
 * DiagramCanvas lays out diagram nodes with ordinary HTML/CSS (so text stays
 * semantic, crawlable and responsive) and draws orthogonal SVG connectors
 * between elements marked with data-node="id". Signals travel along the exact
 * connector geometry using CSS offset-path driven by the Web Animations API,
 * start when the diagram enters the viewport, and pause when it leaves.
 */

export type Side = "top" | "bottom" | "left" | "right";

export type EdgeSpec = {
  id: string;
  from: string;
  to: string;
  fromSide?: Side;
  toSide?: Side;
  route?: "auto" | "under" | "over" | "outside-left" | "outside-right";
  /** Distance in px for loop routes. */
  offset?: number;
  /** Shift the anchor along its side, in px. */
  fromShift?: number;
  toShift?: number;
  /** Where an elbow bends, 0–1 between the two anchors. */
  bend?: number;
  active?: boolean;
  arrow?: boolean;
  muted?: boolean;
};

export type SignalSpec = {
  id: string;
  edges: string[];
  /** Travel time in ms. */
  duration: number;
  /** Full loop length in ms (defaults to duration). */
  cycle?: number;
  delay?: number;
  accent?: boolean;
  once?: boolean;
  /** Fade in/out at the ends of the path. */
  fade?: boolean;
};

export type PulseSpec = {
  target: string;
  keyframes: Keyframe[];
  cycle: number;
  delay?: number;
};

type Props = {
  edges: EdgeSpec[];
  signals?: SignalSpec[];
  pulses?: PulseSpec[];
  /** Alternative connectors when the canvas is narrower than compactBelow px. */
  compactEdges?: EdgeSpec[];
  compactSignals?: SignalSpec[];
  compactBelow?: number;
  /** Draw connectors once when the diagram first enters the viewport. */
  draw?: boolean;
  radius?: number;
  className?: string;
  children: ReactNode;
};

type Pt = { x: number; y: number };
type Rect = { x: number; y: number; w: number; h: number };
type Geo = {
  w: number;
  h: number;
  compact: boolean;
  edges: { id: string; d: string; points: Pt[]; active?: boolean; arrow: boolean; muted?: boolean }[];
};

const crisp = (v: number) => Math.round(v - 0.5) + 0.5;

function anchor(r: Rect, side: Side, shift = 0): Pt {
  switch (side) {
    case "top":
      return { x: r.x + r.w / 2 + shift, y: r.y };
    case "bottom":
      return { x: r.x + r.w / 2 + shift, y: r.y + r.h };
    case "left":
      return { x: r.x, y: r.y + r.h / 2 + shift };
    case "right":
      return { x: r.x + r.w, y: r.y + r.h / 2 + shift };
  }
}

function autoSides(a: Rect, b: Rect): [Side, Side] {
  const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  if (overlapY > Math.min(a.h, b.h) * 0.3) {
    return b.x + b.w / 2 >= a.x + a.w / 2 ? ["right", "left"] : ["left", "right"];
  }
  return b.y + b.h / 2 >= a.y + a.h / 2 ? ["bottom", "top"] : ["top", "bottom"];
}

const horizontal = (s: Side) => s === "left" || s === "right";

function routePoints(a: Rect, b: Rect, e: EdgeSpec): Pt[] {
  const off = e.offset ?? 20;
  if (e.route === "under" || e.route === "over") {
    const side: Side = e.route === "under" ? "bottom" : "top";
    const pa = anchor(a, side, e.fromShift);
    const pb = anchor(b, side, e.toShift);
    const y =
      e.route === "under"
        ? Math.max(a.y + a.h, b.y + b.h) + off
        : Math.min(a.y, b.y) - off;
    return [pa, { x: pa.x, y }, { x: pb.x, y }, pb];
  }
  if (e.route === "outside-left" || e.route === "outside-right") {
    const side: Side = e.route === "outside-right" ? "right" : "left";
    const pa = anchor(a, side, e.fromShift);
    const pb = anchor(b, side, e.toShift);
    const x =
      e.route === "outside-right"
        ? Math.max(a.x + a.w, b.x + b.w) + off
        : Math.min(a.x, b.x) - off;
    return [pa, { x, y: pa.y }, { x, y: pb.y }, pb];
  }
  const [sa, sb] = e.fromSide && e.toSide ? [e.fromSide, e.toSide] : autoSides(a, b);
  const pa = anchor(a, e.fromSide ?? sa, e.fromShift);
  const pb = anchor(b, e.toSide ?? sb, e.toShift);
  const fs = e.fromSide ?? sa;
  const ts = e.toSide ?? sb;
  const t = e.bend ?? 0.5;
  if (horizontal(fs) && horizontal(ts)) {
    if (Math.abs(pa.y - pb.y) < 1.5) return [pa, { x: pb.x, y: pa.y }];
    const mx = pa.x + (pb.x - pa.x) * t;
    return [pa, { x: mx, y: pa.y }, { x: mx, y: pb.y }, pb];
  }
  if (!horizontal(fs) && !horizontal(ts)) {
    if (Math.abs(pa.x - pb.x) < 1.5) return [pa, { x: pa.x, y: pb.y }];
    const my = pa.y + (pb.y - pa.y) * t;
    return [pa, { x: pa.x, y: my }, { x: pb.x, y: my }, pb];
  }
  if (horizontal(fs)) return [pa, { x: pb.x, y: pa.y }, pb];
  return [pa, { x: pa.x, y: pb.y }, pb];
}

function dedupe(points: Pt[]): Pt[] {
  return points.filter(
    (p, i) => i === 0 || Math.abs(p.x - points[i - 1].x) > 0.01 || Math.abs(p.y - points[i - 1].y) > 0.01,
  );
}

export function roundedPath(input: Pt[], r: number): string {
  const pts = dedupe(input);
  if (pts.length < 2) return "";
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i - 1];
    const c = pts[i];
    const n = pts[i + 1];
    const v1 = { x: c.x - p.x, y: c.y - p.y };
    const v2 = { x: n.x - c.x, y: n.y - c.y };
    const l1 = Math.hypot(v1.x, v1.y);
    const l2 = Math.hypot(v2.x, v2.y);
    const cross = v1.x * v2.y - v1.y * v2.x;
    if (l1 < 0.01 || l2 < 0.01 || Math.abs(cross) < 1e-6) {
      d += ` L${c.x},${c.y}`;
      continue;
    }
    const rr = Math.min(r, l1 / 2, l2 / 2);
    const s = { x: c.x - (v1.x / l1) * rr, y: c.y - (v1.y / l1) * rr };
    const e = { x: c.x + (v2.x / l2) * rr, y: c.y + (v2.y / l2) * rr };
    d += ` L${s.x},${s.y} Q${c.x},${c.y} ${e.x},${e.y}`;
  }
  const last = pts[pts.length - 1];
  d += ` L${last.x},${last.y}`;
  return d;
}

function signalKeyframes(s: SignalSpec): Keyframe[] {
  const cycle = Math.max(s.cycle ?? s.duration, s.duration);
  const t = s.duration / cycle;
  const fade = s.fade !== false;
  const f = fade ? Math.min(0.05, t * 0.08) : 0;
  return [
    { offset: 0, offsetDistance: "0%", opacity: fade ? 0 : 1 },
    { offset: f, opacity: 1 },
    { offset: Math.max(f, t - f), opacity: 1 },
    { offset: t, offsetDistance: "100%", opacity: fade || t < 1 ? 0 : 1 },
    { offset: 1, offsetDistance: "100%", opacity: fade || t < 1 ? 0 : 1 },
  ];
}

export default function DiagramCanvas({
  edges,
  signals = [],
  pulses = [],
  compactEdges,
  compactSignals,
  compactBelow = 0,
  draw = false,
  radius = 8,
  className = "",
  children,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [geo, setGeo] = useState<Geo | null>(null);
  const [visible, setVisible] = useState(false);
  const [started, setStarted] = useState(false);
  const animsRef = useRef<Animation[]>([]);
  const onceDone = useRef(false);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  const measureRef = useRef<(() => void) | null>(null);
  const specsRef = useRef({ edges, compactEdges, compactBelow, radius });
  specsRef.current = { edges, compactEdges, compactBelow, radius };

  // Measure node geometry and build connector paths.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let frame = 0;

    const measure = () => {
      frame = 0;
      const { edges: full, compactEdges: compactList, compactBelow: cb, radius: r } = specsRef.current;
      const box = root.getBoundingClientRect();
      const compact = cb > 0 && box.width < cb;
      const list = compact && compactList ? compactList : full;
      const rects = new Map<string, Rect>();
      root.querySelectorAll<HTMLElement>("[data-node]").forEach((el) => {
        const b = el.getBoundingClientRect();
        rects.set(el.dataset.node!, {
          x: b.left - box.left - root.clientLeft,
          y: b.top - box.top - root.clientTop,
          w: b.width,
          h: b.height,
        });
      });
      const out: Geo["edges"] = [];
      for (const e of list) {
        const a = rects.get(e.from);
        const b = rects.get(e.to);
        if (!a || !b || a.w === 0 || b.w === 0) continue;
        const points = routePoints(a, b, e).map((p) => ({ x: crisp(p.x), y: crisp(p.y) }));
        out.push({
          id: e.id,
          d: roundedPath(points, r),
          points,
          active: e.active,
          arrow: e.arrow !== false,
          muted: e.muted,
        });
      }
      setGeo({ w: box.width, h: box.height, compact, edges: out });
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measureRef.current = schedule;
    measure();
    const ro = new ResizeObserver(schedule);
    ro.observe(root);
    root.querySelectorAll("[data-node]").forEach((el) => ro.observe(el));
    document.fonts?.ready.then(schedule).catch(() => {});
    return () => {
      ro.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // Re-measure when the connector structure changes.
  const structureKey = [...edges, ...(compactEdges ?? [])]
    .map((e) => `${e.id}:${e.from}>${e.to}:${e.route ?? ""}`)
    .join("|");
  const firstStructure = useRef(true);
  useEffect(() => {
    if (firstStructure.current) {
      firstStructure.current = false;
      return;
    }
    measureRef.current?.();
  }, [structureKey]);

  // Viewport visibility.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
        if (entry.isIntersecting) setStarted(true);
      },
      { threshold: 0.15 },
    );
    io.observe(root);
    return () => io.disconnect();
  }, []);

  const activeEdges = useMemo(() => {
    if (!geo) return [];
    const list = geo.compact && compactEdges ? compactEdges : edges;
    const state = new Map(list.map((e) => [e.id, e]));
    return geo.edges.map((g) => ({
      ...g,
      active: state.get(g.id)?.active ?? g.active,
      muted: state.get(g.id)?.muted ?? g.muted,
    }));
  }, [geo, edges, compactEdges]);

  const signalPaths = useMemo(() => {
    if (!geo) return [];
    const list = geo.compact && compactSignals ? compactSignals : signals;
    const byId = new Map(geo.edges.map((e) => [e.id, e]));
    return list
      .map((s) => {
        const pts: Pt[] = [];
        for (const id of s.edges) {
          const e = byId.get(id);
          if (e) pts.push(...e.points);
        }
        return { spec: s, d: roundedPath(pts, radius) };
      })
      .filter((s) => s.d);
  }, [geo, signals, compactSignals, radius]);

  const layoutKey = geo ? `${Math.round(geo.w)}x${Math.round(geo.h)}${geo.compact ? "c" : ""}` : "";

  // Create signal + pulse animations once the diagram has been seen.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !started || !geo) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof Element.prototype.animate !== "function") return;

    const anims: Animation[] = [];
    root.querySelectorAll<HTMLElement>(".d-signal").forEach((el) => {
      const spec = signalPaths.find((s) => s.spec.id === el.dataset.signal)?.spec;
      if (!spec) return;
      if (spec.once && onceDone.current) return;
      const cycle = Math.max(spec.cycle ?? spec.duration, spec.duration);
      anims.push(
        el.animate(signalKeyframes(spec), {
          duration: cycle,
          delay: spec.delay ?? 0,
          iterations: spec.once ? 1 : Infinity,
          easing: "linear",
          fill: spec.once ? "both" : "auto",
        }),
      );
    });
    for (const p of pulses) {
      root.querySelectorAll<HTMLElement>(`[data-pulse="${p.target}"]`).forEach((el) => {
        anims.push(
          el.animate(p.keyframes, {
            duration: p.cycle,
            delay: p.delay ?? 0,
            iterations: Infinity,
            easing: "ease-in-out",
          }),
        );
      });
    }
    if (signalPaths.some((s) => s.spec.once)) onceDone.current = true;
    animsRef.current = anims;
    return () => {
      anims.forEach((a) => a.cancel());
      animsRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, layoutKey]);

  // Pause continuous animations while off-screen.
  useEffect(() => {
    for (const a of animsRef.current) {
      if (visible && a.playState === "paused") a.play();
      else if (!visible && a.playState === "running") a.pause();
    }
  }, [visible, layoutKey]);

  const arrowId = `${uid}-arrow`;
  const arrowActiveId = `${uid}-arrow-a`;

  return (
    <div
      ref={rootRef}
      className={`d-canvas ${draw ? "d-draw" : ""} ${draw && started ? "is-drawn" : ""} ${className}`}
    >
      <svg
        className="d-layer"
        aria-hidden="true"
        focusable="false"
        width={geo?.w ?? 0}
        height={geo?.h ?? 0}
        viewBox={geo ? `0 0 ${geo.w} ${geo.h}` : undefined}
      >
        <defs>
          <marker
            id={arrowId}
            viewBox="0 0 5 5"
            markerWidth="5"
            markerHeight="5"
            refX="5"
            refY="2.5"
            orient="auto"
            markerUnits="userSpaceOnUse"
          >
            <path className="d-arrow" d="M0,0 L5,2.5 L0,5 z" />
          </marker>
          <marker
            id={arrowActiveId}
            viewBox="0 0 5 5"
            markerWidth="5"
            markerHeight="5"
            refX="5"
            refY="2.5"
            orient="auto"
            markerUnits="userSpaceOnUse"
          >
            <path className="d-arrow d-arrow-active" d="M0,0 L5,2.5 L0,5 z" />
          </marker>
        </defs>
        {activeEdges.map((e) => (
          <path
            key={e.id}
            className="d-edge"
            d={e.d}
            pathLength={draw ? 1 : undefined}
            data-active={e.active ? "true" : undefined}
            data-muted={e.muted ? "true" : undefined}
            markerEnd={e.arrow ? `url(#${e.active ? arrowActiveId : arrowId})` : undefined}
          />
        ))}
      </svg>
      <div className="d-layer" aria-hidden="true">
        {signalPaths.map((s) => (
          <span
            key={`${s.spec.id}-${layoutKey}`}
            className="d-signal"
            data-signal={s.spec.id}
            data-accent={s.spec.accent ? "true" : undefined}
            style={{ offsetPath: `path("${s.d}")` }}
          />
        ))}
      </div>
      <div className="d-content">{children}</div>
    </div>
  );
}
