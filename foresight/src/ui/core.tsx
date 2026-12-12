import React from 'react';
import { AccessibilityInfo, ActivityIndicator, Platform, Pressable, StyleProp, StyleSheet, Text, TextProps, TextStyle, View, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { colors, radius, space, MIN_TOUCH, hitSlop } from '../theme/tokens';
import { type, TypeVariant } from '../theme/typography';
import { useApp } from '../state/store';
import { haptic } from '../lib/haptics';

export type IconName = React.ComponentProps<typeof Feather>['name'];

// ─── Text ───────────────────────────────────────────────────────────────────

export interface TxtProps extends TextProps {
  v?: TypeVariant;
  c?: string;
  align?: TextStyle['textAlign'];
  style?: StyleProp<TextStyle>;
}

export function Txt({ v = 'body', c = colors.text, align, style, ...rest }: TxtProps) {
  return <Text maxFontSizeMultiplier={1.6} {...rest} style={[type[v], { color: c, textAlign: align }, style]} />;
}

export function Icon({ name, size = 18, color = colors.text2, style }: { name: IconName; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  return <Feather name={name} size={size} color={color} style={style} />;
}

// ─── Surfaces ───────────────────────────────────────────────────────────────

let reduceTransparencySystem = false;
AccessibilityInfo.isReduceTransparencyEnabled?.().then((v) => (reduceTransparencySystem = v)).catch(() => {});

export function useGlassEnabled(): boolean {
  const reduce = useApp((s) => s.data?.prefs.reduceTransparency ?? false);
  // Real blur on iOS only; Android and web use the solid translucent fallback for performance.
  return Platform.OS === 'ios' && !reduce && !reduceTransparencySystem;
}

export interface CardProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
}

/** Solid elevated surface for everyday content. */
export function Card({ children, style, padded = true, onPress, accessibilityLabel }: CardProps) {
  const body = <View style={[styles.card, padded && styles.padded, style]}>{children}</View>;
  if (!onPress) return body;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={({ pressed }) => [pressed && { opacity: 0.86 }]}>
      {body}
    </Pressable>
  );
}

/**
 * Glass surface for premium, data-dense cards. Uses a blur on iOS and a solid translucent
 * fallback elsewhere, so hierarchy holds without transparency.
 */
export function Glass({ children, style, padded = true, gradient, onPress, accessibilityLabel }: CardProps & { gradient?: readonly [string, string, ...string[]] }) {
  const blur = useGlassEnabled();
  const inner = (
    <View style={[styles.glass, style]}>
      {gradient ? <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} /> : blur ? <BlurView intensity={28} tint="dark" style={StyleSheet.absoluteFill} /> : <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.elevated }]} />}
      {!gradient && blur ? <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.glassFill }]} /> : null}
      <View style={[StyleSheet.absoluteFill, styles.glassHighlight]} pointerEvents="none" />
      <View style={padded ? styles.padded : undefined}>{children}</View>
    </View>
  );
  if (!onPress) return inner;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={({ pressed }) => [pressed && { opacity: 0.9, transform: [{ scale: 0.995 }] }]}>
      {inner}
    </Pressable>
  );
}

// ─── Buttons ────────────────────────────────────────────────────────────────

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive' | 'accent2';

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  loading,
  style,
  small,
  accessibilityHint,
}: {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
  accessibilityHint?: string;
}) {
  const bg = { primary: colors.accent, secondary: colors.elevated2, ghost: 'transparent', destructive: colors.negativeSoft, accent2: colors.accent2Soft }[variant];
  const fg = { primary: '#14121F', secondary: colors.text, ghost: colors.accent, destructive: colors.negative, accent2: colors.accent2 }[variant];
  return (
    <Pressable
      onPress={() => {
        if (disabled || loading) return;
        haptic('light');
        onPress?.();
      }}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      accessibilityHint={accessibilityHint}
      hitSlop={small ? hitSlop : undefined}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: bg, borderColor: variant === 'secondary' ? colors.glassBorder : 'transparent', opacity: disabled ? 0.45 : pressed ? 0.82 : 1 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Feather name={icon} size={small ? 15 : 17} color={fg} /> : null}
      <Txt v={small ? 'smallMedium' : 'bodyMedium'} c={fg} style={{ fontFamily: 'Inter_600SemiBold' }}>
        {title}
      </Txt>
    </Pressable>
  );
}

export function IconButton({ name, onPress, label, color = colors.text, size = 20, filled, style }: { name: IconName; onPress: () => void; label: string; color?: string; size?: number; filled?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      onPress={() => {
        haptic('light');
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={hitSlop}
      style={({ pressed }) => [styles.iconButton, filled && { backgroundColor: colors.elevated2, borderColor: colors.glassBorder, borderWidth: StyleSheet.hairlineWidth }, { opacity: pressed ? 0.7 : 1 }, style]}
    >
      <Feather name={name} size={size} color={color} />
    </Pressable>
  );
}

// ─── Status ─────────────────────────────────────────────────────────────────

export type Tone = 'positive' | 'negative' | 'warning' | 'info' | 'accent' | 'neutral' | 'accent2';

export const toneColor: Record<Tone, { fg: string; bg: string; icon: IconName }> = {
  positive: { fg: colors.positive, bg: colors.positiveSoft, icon: 'check-circle' },
  negative: { fg: colors.negative, bg: colors.negativeSoft, icon: 'alert-octagon' },
  warning: { fg: colors.warning, bg: colors.warningSoft, icon: 'alert-triangle' },
  info: { fg: colors.info, bg: colors.infoSoft, icon: 'info' },
  accent: { fg: colors.accent, bg: colors.accentSoft, icon: 'star' },
  accent2: { fg: colors.accent2, bg: colors.accent2Soft, icon: 'check' },
  neutral: { fg: colors.text2, bg: 'rgba(255,255,255,0.06)', icon: 'minus-circle' },
};

/** Status label that never relies on colour alone: it always carries an icon and text. */
export function Badge({ tone = 'neutral', label, icon, style, small }: { tone?: Tone; label: string; icon?: IconName | null; style?: StyleProp<ViewStyle>; small?: boolean }) {
  const t = toneColor[tone];
  const ic = icon === null ? null : icon ?? t.icon;
  return (
    <View style={[styles.badge, small && { paddingVertical: 2, paddingHorizontal: 7 }, { backgroundColor: t.bg }, style]} accessible accessibilityLabel={label}>
      {ic ? <Feather name={ic} size={small ? 11 : 12} color={t.fg} /> : null}
      <Txt v="caption" c={t.fg} style={{ letterSpacing: 0.2 }}>
        {label}
      </Txt>
    </View>
  );
}

export function ProgressBar({ value, color = colors.accent, track = 'rgba(255,255,255,0.07)', height = 6, marker, label }: { value: number; color?: string; track?: string; height?: number; marker?: number; label?: string }) {
  const v = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }} style={{ height, backgroundColor: track, borderRadius: height, overflow: 'hidden' }}>
      <View style={{ width: `${v * 100}%`, height, backgroundColor: color, borderRadius: height }} />
      {marker != null && marker > 0 && marker < 1 ? <View style={{ position: 'absolute', left: `${marker * 100}%`, top: 0, bottom: 0, width: 2, backgroundColor: colors.text }} /> : null}
    </View>
  );
}

export function Divider({ style, inset = 0 }: { style?: StyleProp<ViewStyle>; inset?: number }) {
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: colors.hairline, marginLeft: inset }, style]} />;
}

export function Section({ title, action, onAction, children, style, subtitle }: { title?: string; action?: string; onAction?: () => void; children?: React.ReactNode; style?: StyleProp<ViewStyle>; subtitle?: string }) {
  return (
    <View style={[{ marginTop: space.xxl }, style]}>
      {title ? (
        <View style={styles.sectionHead}>
          <View style={{ flex: 1 }}>
            <Txt v="section" accessibilityRole="header">
              {title}
            </Txt>
            {subtitle ? (
              <Txt v="small" c={colors.text2} style={{ marginTop: 2 }}>
                {subtitle}
              </Txt>
            ) : null}
          </View>
          {action && onAction ? (
            <Pressable onPress={onAction} hitSlop={hitSlop} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
              <Txt v="smallMedium" c={colors.accent}>
                {action}
              </Txt>
              <Feather name="chevron-right" size={15} color={colors.accent} />
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}

export function EmptyState({ icon = 'inbox', title, body, action, onAction }: { icon?: IconName; title: string; body?: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Feather name={icon} size={22} color={colors.accent} />
      </View>
      <Txt v="section" align="center">
        {title}
      </Txt>
      {body ? (
        <Txt v="small" c={colors.text2} align="center" style={{ marginTop: 6, maxWidth: 300 }}>
          {body}
        </Txt>
      ) : null}
      {action && onAction ? <Button title={action} onPress={onAction} small variant="secondary" style={{ marginTop: space.lg }} icon="plus" /> : null}
    </View>
  );
}

export function ListRow({
  icon,
  iconColor = colors.text2,
  iconBg = 'rgba(255,255,255,0.05)',
  title,
  subtitle,
  value,
  valueColor = colors.text,
  meta,
  onPress,
  chevron = !!onPress,
  right,
  accessibilityLabel,
  disabled,
  dense,
}: {
  icon?: IconName;
  iconColor?: string;
  iconBg?: string;
  title: string;
  subtitle?: string | React.ReactNode;
  value?: string;
  valueColor?: string;
  meta?: string | React.ReactNode;
  onPress?: () => void;
  chevron?: boolean;
  right?: React.ReactNode;
  accessibilityLabel?: string;
  disabled?: boolean;
  dense?: boolean;
}) {
  const content = (
    <View style={[styles.row, dense && { paddingVertical: 9 }, disabled && { opacity: 0.5 }]}>
      {icon ? (
        <View style={[styles.rowIcon, { backgroundColor: iconBg }]}>
          <Feather name={icon} size={17} color={iconColor} />
        </View>
      ) : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt v="bodyMedium" numberOfLines={1}>
          {title}
        </Txt>
        {subtitle ? (
          typeof subtitle === 'string' ? (
            <Txt v="small" c={colors.text2} numberOfLines={2} style={{ marginTop: 1 }}>
              {subtitle}
            </Txt>
          ) : (
            subtitle
          )
        ) : null}
      </View>
      {right}
      {value != null || meta != null ? (
        <View style={{ alignItems: 'flex-end', marginLeft: space.sm, maxWidth: '45%' }}>
          {value != null ? (
            <Txt v="amountS" c={valueColor} numberOfLines={1}>
              {value}
            </Txt>
          ) : null}
          {meta != null ? typeof meta === 'string' ? <Txt v="caption" c={colors.muted} numberOfLines={1} style={{ marginTop: 2 }}>{meta}</Txt> : meta : null}
        </View>
      ) : null}
      {chevron ? <Feather name="chevron-right" size={17} color={colors.muted} style={{ marginLeft: 4 }} /> : null}
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? `${title}${value ? `, ${value}` : ''}`} style={({ pressed }) => [{ borderRadius: radius.md }, pressed && { backgroundColor: 'rgba(255,255,255,0.03)' }]}>
      {content}
    </Pressable>
  );
}

export function KeyValue({ label, value, valueColor = colors.text, hint, strong }: { label: string; value: string; valueColor?: string; hint?: string; strong?: boolean }) {
  return (
    <View style={styles.kv}>
      <View style={{ flex: 1, paddingRight: space.md }}>
        <Txt v="small" c={colors.text2}>
          {label}
        </Txt>
        {hint ? (
          <Txt v="caption" c={colors.muted} style={{ marginTop: 1 }}>
            {hint}
          </Txt>
        ) : null}
      </View>
      <Txt v={strong ? 'amountM' : 'amountS'} c={valueColor} style={{ textAlign: 'right' }}>
        {value}
      </Txt>
    </View>
  );
}

export function Note({ children, tone = 'neutral', icon, style }: { children: React.ReactNode; tone?: Tone; icon?: IconName; style?: StyleProp<ViewStyle> }) {
  const t = toneColor[tone];
  return (
    <View style={[styles.note, { backgroundColor: tone === 'neutral' ? 'rgba(255,255,255,0.035)' : t.bg }, style]}>
      <Feather name={icon ?? (tone === 'neutral' ? 'info' : t.icon)} size={15} color={tone === 'neutral' ? colors.text2 : t.fg} style={{ marginTop: 2 }} />
      <Txt v="small" c={tone === 'neutral' ? colors.text2 : colors.text} style={{ flex: 1 }}>
        {children}
      </Txt>
    </View>
  );
}

export function Segmented<T extends string>({ options, value, onChange, style, small }: { options: { key: T; label: string }[]; value: T; onChange: (v: T) => void; style?: StyleProp<ViewStyle>; small?: boolean }) {
  return (
    <View style={[styles.segment, style]} accessibilityRole="tablist">
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => {
              if (!active) haptic('selection');
              onChange(o.key);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[styles.segmentItem, small && { paddingVertical: 6 }, active && styles.segmentActive]}
          >
            <Txt v="smallMedium" c={active ? colors.text : colors.text2} numberOfLines={1}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress: () => void; icon?: IconName }) {
  return (
    <Pressable
      onPress={() => {
        haptic('selection');
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={[styles.chip, active && { backgroundColor: colors.accentSoft, borderColor: 'rgba(180,167,250,0.4)' }]}
    >
      {icon ? <Feather name={icon} size={13} color={active ? colors.accent : colors.text2} /> : null}
      <Txt v="smallMedium" c={active ? colors.accent : colors.text2}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function Stat({ label, value, sub, color = colors.text, style }: { label: string; value: string; sub?: string; color?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ flex: 1, minWidth: 0 }, style]}>
      <Txt v="caption" c={colors.text2} numberOfLines={1}>
        {label}
      </Txt>
      <Txt v="amountM" c={color} numberOfLines={1} adjustsFontSizeToFit style={{ marginTop: 3 }}>
        {value}
      </Txt>
      {sub ? (
        <Txt v="caption" c={colors.muted} numberOfLines={1} style={{ marginTop: 1 }}>
          {sub}
        </Txt>
      ) : null}
    </View>
  );
}

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }} accessibilityLabel={label}>
      <ActivityIndicator color={colors.accent} />
    </View>
  );
}

export const styles = StyleSheet.create({
  card: { backgroundColor: colors.elevated, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.glassBorder },
  padded: { padding: space.lg },
  glass: { borderRadius: radius.xl, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.glassBorder },
  glassHighlight: { borderRadius: radius.xl, borderTopWidth: 1, borderColor: colors.glassHighlight },
  button: { minHeight: 50, borderRadius: radius.md, paddingHorizontal: space.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, borderWidth: StyleSheet.hairlineWidth },
  buttonSmall: { minHeight: 38, paddingHorizontal: space.md, borderRadius: radius.sm + 2 },
  iconButton: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, alignItems: 'center', justifyContent: 'center' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 4, paddingHorizontal: 9, borderRadius: radius.pill, alignSelf: 'flex-start' },
  sectionHead: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: space.md, paddingHorizontal: 2 },
  empty: { alignItems: 'center', paddingVertical: space.xxxl, paddingHorizontal: space.xl },
  emptyIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center', marginBottom: space.md },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: space.md, minHeight: MIN_TOUCH + 8 },
  rowIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  kv: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 9 },
  note: { flexDirection: 'row', gap: space.sm, padding: space.md, borderRadius: radius.md },
  segment: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: radius.md, padding: 3 },
  segmentItem: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 8, borderRadius: radius.sm + 1, minHeight: 34 },
  segmentActive: { backgroundColor: colors.elevated2, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.glassBorder },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 7, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.glassBorder, backgroundColor: 'rgba(255,255,255,0.03)', minHeight: 34 },
});
