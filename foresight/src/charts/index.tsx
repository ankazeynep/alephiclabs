import React, { useMemo, useState } from 'react';
import { GestureResponderEvent, LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient as SvgGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { colors } from '../theme/tokens';
import { fonts } from '../theme/typography';
import { Txt } from '../ui/core';

/**
 * Lightweight SVG charts. Every chart takes an `accessibilityLabel` that states the key
 * numbers in words, because the drawing itself is not readable by screen readers.
 */

function useWidth(initial = 320) {
  const [w, setW] = useState(initial);
  const onLayout = (e: LayoutChangeEvent) => {
    const nw = Math.round(e.nativeEvent.layout.width);
    if (nw > 0 && nw !== w) setW(nw);
  };
  return [w, onLayout] as const;
}

function niceRange(min: number, max: number): [number, number] {
  if (min === max) return [min - 1, max + 1];
  const pad = (max - min) * 0.08;
  return [min - pad, max + pad];
}

export interface LineSeries {
  key: string;
  values: number[];
  color: string;
  dashed?: boolean;
  fill?: boolean;
  width?: number;
  label?: string;
}

export interface LineChartProps {
  series: LineSeries[];
  labels: string[];
  height?: number;
  /** Horizontal reference lines, e.g. minimum reserve. */
  refs?: { value: number; color: string; label?: string; dashed?: boolean }[];
  /** Shade the area below zero in the negative colour. */
  shadeNegative?: boolean;
  formatValue: (v: number) => string;
  accessibilityLabel: string;
  /** Index labels to show on the x axis. */
  ticks?: number[];
  markers?: { index: number; color: string }[];
}

export function LineChart({ series, labels, height = 180, refs = [], shadeNegative = true, formatValue, accessibilityLabel, ticks, markers = [] }: LineChartProps) {
  const [width, onLayout] = useWidth();
  const [active, setActive] = useState<number | null>(null);
  const n = labels.length;
  const padTop = 10;
  const padBottom = 20;
  const chartH = height - padTop - padBottom;
  const { min, max } = useMemo(() => {
    let lo = Infinity;
    let hi = -Infinity;
    for (const s of series) for (const v of s.values) {
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
    for (const r of refs) {
      lo = Math.min(lo, r.value);
      hi = Math.max(hi, r.value);
    }
    if (!Number.isFinite(lo)) return { min: 0, max: 1 };
    const [a, b] = niceRange(lo, hi);
    return { min: a, max: b };
  }, [series, refs]);
  const x = (i: number) => (n <= 1 ? 0 : (i / (n - 1)) * width);
  const y = (v: number) => padTop + (1 - (v - min) / (max - min)) * chartH;
  const path = (vals: number[]) => {
    let d = '';
    vals.forEach((v, i) => {
      d += `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
    });
    return d;
  };
  const zeroY = y(0);
  const tickIdx = ticks ?? (n > 1 ? [0, Math.round((n - 1) / 2), n - 1] : [0]);
  const onTouch = (e: GestureResponderEvent) => {
    const lx = e.nativeEvent.locationX;
    const i = Math.max(0, Math.min(n - 1, Math.round((lx / width) * (n - 1))));
    setActive(i);
  };
  const primary = series[0];
  return (
    <View onLayout={onLayout} accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      <View
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={onTouch}
        onResponderMove={onTouch}
        onResponderRelease={() => setTimeout(() => setActive(null), 1800)}
        onResponderTerminationRequest={() => true}
      >
        <Svg width={width} height={height}>
          <Defs>
            {series.map((s) => (
              <SvgGradient key={s.key} id={`fill-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={s.color} stopOpacity={0.28} />
                <Stop offset="1" stopColor={s.color} stopOpacity={0} />
              </SvgGradient>
            ))}
          </Defs>
          {shadeNegative && min < 0 ? <Rect x={0} y={zeroY} width={width} height={Math.max(0, padTop + chartH - zeroY)} fill={colors.negative} opacity={0.07} /> : null}
          {min < 0 && max > 0 ? <Line x1={0} x2={width} y1={zeroY} y2={zeroY} stroke="rgba(255,255,255,0.16)" strokeWidth={1} /> : null}
          {refs.map((r, i) => (
            <G key={i}>
              <Line x1={0} x2={width} y1={y(r.value)} y2={y(r.value)} stroke={r.color} strokeWidth={1} strokeDasharray={r.dashed === false ? undefined : '4 4'} opacity={0.75} />
              {r.label ? (
                <SvgText x={width - 2} y={y(r.value) - 4} fill={r.color} fontSize={10} fontFamily={fonts.medium} textAnchor="end">
                  {r.label}
                </SvgText>
              ) : null}
            </G>
          ))}
          {series.map((s) =>
            s.fill && s.values.length > 1 ? <Path key={`f-${s.key}`} d={`${path(s.values)}L${x(s.values.length - 1)},${padTop + chartH}L0,${padTop + chartH}Z`} fill={`url(#fill-${s.key})`} /> : null,
          )}
          {series.map((s) => (
            <Path key={s.key} d={path(s.values)} stroke={s.color} strokeWidth={s.width ?? 2} fill="none" strokeDasharray={s.dashed ? '5 4' : undefined} strokeLinejoin="round" strokeLinecap="round" />
          ))}
          {markers.map((m, i) => (primary && primary.values[m.index] != null ? <Circle key={i} cx={x(m.index)} cy={y(primary.values[m.index])} r={4} fill={m.color} stroke={colors.bg} strokeWidth={1.5} /> : null))}
          {tickIdx.map((i, k) => (
            <SvgText key={k} x={Math.min(Math.max(x(i), 2), width - 2)} y={height - 4} fill={colors.muted} fontSize={10} fontFamily={fonts.medium} textAnchor={k === 0 ? 'start' : k === tickIdx.length - 1 ? 'end' : 'middle'}>
              {labels[i] ?? ''}
            </SvgText>
          ))}
          {active != null ? (
            <G>
              <Line x1={x(active)} x2={x(active)} y1={padTop} y2={padTop + chartH} stroke="rgba(255,255,255,0.3)" strokeWidth={1} />
              {series.map((s) => (s.values[active] != null ? <Circle key={s.key} cx={x(active)} cy={y(s.values[active])} r={3.5} fill={s.color} /> : null))}
            </G>
          ) : null}
        </Svg>
      </View>
      {active != null ? (
        <View style={[styles.tooltip, { left: Math.min(Math.max(x(active) - 70, 0), width - 140) }]} pointerEvents="none">
          <Txt v="caption" c={colors.text2}>
            {labels[active]}
          </Txt>
          {series.map((s) => (
            <Txt key={s.key} v="num" c={s.color} numberOfLines={1}>
              {s.label ? `${s.label} ` : ''}
              {formatValue(s.values[active] ?? 0)}
            </Txt>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export interface BarGroup {
  label: string;
  values: { value: number; color: string }[];
}

/** Grouped vertical bars (e.g. income vs outflow per month). Values below zero hang from the axis. */
export function BarChart({ groups, height = 160, accessibilityLabel, formatValue }: { groups: BarGroup[]; height?: number; accessibilityLabel: string; formatValue?: (v: number) => string }) {
  const [width, onLayout] = useWidth();
  const padBottom = 18;
  const chartH = height - padBottom - 6;
  let hi = 0;
  let lo = 0;
  for (const g of groups) for (const v of g.values) {
    hi = Math.max(hi, v.value);
    lo = Math.min(lo, v.value);
  }
  if (hi === lo) hi = lo + 1;
  const y = (v: number) => 6 + (1 - (v - lo) / (hi - lo)) * chartH;
  const groupW = width / Math.max(1, groups.length);
  const per = groups[0]?.values.length ?? 1;
  const barW = Math.max(3, Math.min(16, (groupW * 0.7) / per));
  const showEvery = groups.length > 8 ? Math.ceil(groups.length / 6) : 1;
  return (
    <View onLayout={onLayout} accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      <Svg width={width} height={height}>
        <Line x1={0} x2={width} y1={y(0)} y2={y(0)} stroke="rgba(255,255,255,0.12)" />
        {groups.map((g, gi) => {
          const cx = groupW * gi + groupW / 2;
          const start = cx - (barW * per + 2 * (per - 1)) / 2;
          return (
            <G key={gi}>
              {g.values.map((v, vi) => {
                const top = y(Math.max(v.value, 0));
                const bottom = y(Math.min(v.value, 0));
                return <Rect key={vi} x={start + vi * (barW + 2)} y={top} width={barW} height={Math.max(1, bottom - top)} rx={Math.min(3, barW / 2)} fill={v.color} />;
              })}
              {gi % showEvery === 0 ? (
                <SvgText x={cx} y={height - 3} fill={colors.muted} fontSize={10} fontFamily={fonts.medium} textAnchor="middle">
                  {g.label}
                </SvgText>
              ) : null}
            </G>
          );
        })}
        {formatValue ? (
          <SvgText x={0} y={12} fill={colors.muted} fontSize={10} fontFamily={fonts.medium}>
            {formatValue(hi)}
          </SvgText>
        ) : null}
      </Svg>
    </View>
  );
}

/** Donut with a centred label; segments carry their own colours. */
export function DonutChart({ segments, size = 150, thickness = 16, center, sub, accessibilityLabel }: { segments: { value: number; color: string }[]; size?: number; thickness?: number; center?: string; sub?: string; accessibilityLabel: string }) {
  const total = segments.reduce((s, x) => s + Math.max(0, x.value), 0);
  const r = (size - thickness) / 2;
  const c = size / 2;
  let angle = -Math.PI / 2;
  const arcs = total > 0 ? segments.filter((s) => s.value > 0).map((s) => {
    const a = (s.value / total) * Math.PI * 2;
    const gap = segments.length > 1 ? 0.03 : 0;
    const a0 = angle + gap / 2;
    const a1 = angle + a - gap / 2;
    angle += a;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    if (a >= Math.PI * 2 - 0.0001) return { d: '', full: true, color: s.color };
    const d = `M${c + r * Math.cos(a0)},${c + r * Math.sin(a0)} A${r},${r} 0 ${large} 1 ${c + r * Math.cos(a1)},${c + r * Math.sin(a1)}`;
    return { d, full: false, color: s.color };
  }) : [];
  return (
    <View style={{ width: size, height: size }} accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      <Svg width={size} height={size}>
        <Circle cx={c} cy={c} r={r} stroke="rgba(255,255,255,0.06)" strokeWidth={thickness} fill="none" />
        {arcs.map((a, i) => (a.full ? <Circle key={i} cx={c} cy={c} r={r} stroke={a.color} strokeWidth={thickness} fill="none" /> : <Path key={i} d={a.d} stroke={a.color} strokeWidth={thickness} fill="none" strokeLinecap="butt" />))}
      </Svg>
      {center ? (
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          <Txt v="amountM" numberOfLines={1} adjustsFontSizeToFit style={{ maxWidth: size - thickness * 2 - 8 }}>
            {center}
          </Txt>
          {sub ? (
            <Txt v="caption" c={colors.text2}>
              {sub}
            </Txt>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/** A single horizontal bar split into parts (e.g. protected / reserve / available). */
export function StackedBar({ parts, height = 10, accessibilityLabel }: { parts: { value: number; color: string }[]; height?: number; accessibilityLabel: string }) {
  const total = parts.reduce((s, p) => s + Math.max(0, p.value), 0);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel} style={{ flexDirection: 'row', height, borderRadius: height, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.06)', gap: 2 }}>
      {total > 0 ? parts.filter((p) => p.value > 0).map((p, i) => <View key={i} style={{ flex: p.value / total, backgroundColor: p.color }} />) : null}
    </View>
  );
}

export function Sparkline({ values, color = colors.accent, width = 80, height = 28 }: { values: number[]; color?: string; width?: number; height?: number }) {
  if (values.length < 2) return <View style={{ width, height }} />;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const d = values.map((v, i) => `${i === 0 ? 'M' : 'L'}${((i / (values.length - 1)) * width).toFixed(1)},${(2 + (1 - (v - lo) / span) * (height - 4)).toFixed(1)}`).join('');
  return (
    <Svg width={width} height={height} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d={d} stroke={color} strokeWidth={1.6} fill="none" strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}

/** Legend row with colour swatch AND text, so meaning never depends on colour alone. */
export function Legend({ items }: { items: { label: string; color: string; dashed?: boolean }[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 8 }}>
      {items.map((it) => (
        <View key={it.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ width: 14, height: it.dashed ? 0 : 3, borderRadius: 2, backgroundColor: it.dashed ? 'transparent' : it.color, borderTopWidth: it.dashed ? 2 : 0, borderStyle: it.dashed ? 'dashed' : 'solid', borderColor: it.color }} />
          <Txt v="caption" c={colors.text2}>
            {it.label}
          </Txt>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tooltip: { position: 'absolute', top: 0, width: 140, backgroundColor: colors.elevated2, borderRadius: 10, padding: 8, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.glassBorder },
});
