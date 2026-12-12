import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Switch, TextInput, TextInputProps, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Feather } from '@expo/vector-icons';
import { colors, radius, space } from '../theme/tokens';
import { fonts } from '../theme/typography';
import { Txt, IconName, Button, Segmented } from './core';
import { Sheet } from './Sheet';
import { currencyInfo, formatNumber, Minor, parseMoneyInput } from '../domain/money';
import { fromDateObject, isValidDate, ISODate, toDateObject, formatDate } from '../domain/dates';
import { Frequency, FREQUENCY_LABELS, Schedule } from '../domain/schedule';
import { useApp } from '../state/store';
import { haptic } from '../lib/haptics';

export function FieldLabel({ label, hint, error }: { label: string; hint?: string; error?: string | null }) {
  return (
    <View style={{ marginBottom: 6 }}>
      <Txt v="smallMedium" c={colors.text2}>
        {label}
      </Txt>
      {error ? (
        <Txt v="caption" c={colors.negative} style={{ marginTop: 2 }} accessibilityLiveRegion="polite">
          {error}
        </Txt>
      ) : hint ? (
        <Txt v="caption" c={colors.muted} style={{ marginTop: 2 }}>
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}

export function Field({ label, hint, error, children, style }: { label?: string; hint?: string; error?: string | null; children: React.ReactNode; style?: any }) {
  return (
    <View style={[{ marginBottom: space.lg }, style]}>
      {label ? <FieldLabel label={label} hint={hint} error={error} /> : null}
      {children}
    </View>
  );
}

export function TextField({ label, hint, error, value, onChangeText, placeholder, multiline, style, ...rest }: { label?: string; hint?: string; error?: string | null } & TextInputProps) {
  return (
    <Field label={label} hint={hint} error={error} style={style}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        multiline={multiline}
        accessibilityLabel={label}
        style={[styles.input, multiline && { minHeight: 84, paddingTop: 12, textAlignVertical: 'top' }, error ? styles.inputError : null]}
        selectionColor={colors.accent}
        keyboardAppearance="dark"
        {...rest}
      />
    </Field>
  );
}

/** Currency input that keeps an integer minor-unit value. */
export function MoneyField({ label, hint, error, value, onChange, allowNegative, placeholder = '0.00', style, autoFocus, large }: { label?: string; hint?: string; error?: string | null; value: Minor | null | undefined; onChange: (v: Minor | null) => void; allowNegative?: boolean; placeholder?: string; style?: any; autoFocus?: boolean; large?: boolean }) {
  const currency = useApp((s) => s.data?.prefs.currency ?? 'USD');
  const info = currencyInfo(currency);
  const toText = (v: Minor | null | undefined) => (v == null ? '' : formatNumber(v / 10 ** info.minorDigits, info.minorDigits, 'comma_dot').replace(/,/g, ''));
  const [text, setText] = useState(toText(value));
  // When the value changes from outside (not from typing), show it. Adjusted during render.
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    if (parseMoneyInput(text, currency) !== (value ?? null)) setText(toText(value));
  }
  return (
    <Field label={label} hint={hint} error={error} style={style}>
      <View style={[styles.input, styles.moneyWrap, large && { minHeight: 64 }, error ? styles.inputError : null]}>
        <Txt v={large ? 'heading' : 'bodyMedium'} c={colors.text2}>
          {info.symbol}
        </Txt>
        <TextInput
          value={text}
          onChangeText={(t) => {
            const cleaned = allowNegative ? t : t.replace('-', '');
            setText(cleaned);
            onChange(parseMoneyInput(cleaned, currency));
          }}
          keyboardType={allowNegative ? 'numbers-and-punctuation' : 'decimal-pad'}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          accessibilityLabel={label ? `${label}, amount in ${info.name}` : 'Amount'}
          style={[styles.moneyInput, large && { fontSize: 28, fontFamily: fonts.semibold }]}
          selectionColor={colors.accent}
          keyboardAppearance="dark"
          autoFocus={autoFocus}
        />
      </View>
    </Field>
  );
}

export function NumberField({ label, hint, error, value, onChange, suffix, decimals = 0, placeholder, style }: { label?: string; hint?: string; error?: string | null; value: number | null | undefined; onChange: (v: number | null) => void; suffix?: string; decimals?: number; placeholder?: string; style?: any }) {
  const [text, setText] = useState(value == null ? '' : String(value));
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    const n = text.trim() === '' ? null : Number(text.replace(',', '.'));
    if (n !== (value ?? null)) setText(value == null ? '' : String(value));
  }
  return (
    <Field label={label} hint={hint} error={error} style={style}>
      <View style={[styles.input, styles.moneyWrap, error ? styles.inputError : null]}>
        <TextInput
          value={text}
          onChangeText={(t) => {
            setText(t);
            const n = t.trim() === '' ? null : Number(t.replace(',', '.'));
            onChange(n == null || Number.isNaN(n) ? null : decimals === 0 ? Math.round(n) : n);
          }}
          keyboardType={decimals ? 'decimal-pad' : 'number-pad'}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          accessibilityLabel={label}
          style={[styles.moneyInput, { marginLeft: 0 }]}
          selectionColor={colors.accent}
          keyboardAppearance="dark"
        />
        {suffix ? (
          <Txt v="bodyMedium" c={colors.text2}>
            {suffix}
          </Txt>
        ) : null}
      </View>
    </Field>
  );
}

function PickerButton({ label, value, placeholder, onPress, icon = 'chevron-down', error }: { label?: string; value?: string | null; placeholder?: string; onPress: () => void; icon?: IconName; error?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${label ?? 'Select'}: ${value ?? placeholder ?? 'not set'}`} style={({ pressed }) => [styles.input, styles.picker, error ? styles.inputError : null, pressed && { opacity: 0.8 }]}>
      <Txt v="body" c={value ? colors.text : colors.muted} numberOfLines={1} style={{ flex: 1 }}>
        {value ?? placeholder ?? 'Select'}
      </Txt>
      <Feather name={icon} size={17} color={colors.text2} />
    </Pressable>
  );
}

export function DateField({ label, hint, error, value, onChange, minimumDate, maximumDate, optional, style }: { label?: string; hint?: string; error?: string | null; value: ISODate | null | undefined; onChange: (d: ISODate | null) => void; minimumDate?: ISODate; maximumDate?: ISODate; optional?: boolean; style?: any }) {
  const [open, setOpen] = useState(false);
  const dateFormat = useApp((s) => s.data?.prefs.dateFormat ?? 'MDY');
  const [webText, setWebText] = useState(value ?? '');
  const display = value ? formatDate(value, dateFormat, { weekday: true }) : null;
  if (Platform.OS === 'web') {
    return (
      <Field label={label} hint={hint ?? 'YYYY-MM-DD'} error={error} style={style}>
        <TextInput
          value={webText}
          onChangeText={(t) => {
            setWebText(t);
            if (isValidDate(t)) onChange(t);
            else if (!t && optional) onChange(null);
          }}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={colors.muted}
          style={styles.input}
          accessibilityLabel={label}
        />
      </Field>
    );
  }
  const current = value ? toDateObject(value) : new Date();
  const openPicker = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: current,
        mode: 'date',
        minimumDate: minimumDate ? toDateObject(minimumDate) : undefined,
        maximumDate: maximumDate ? toDateObject(maximumDate) : undefined,
        onChange: (e, d) => {
          if (e.type === 'set' && d) onChange(fromDateObject(d));
        },
      });
    } else setOpen(true);
  };
  return (
    <Field label={label} hint={hint} error={error} style={style}>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <PickerButton label={label} value={display} placeholder={optional ? 'Not set' : 'Choose a date'} onPress={openPicker} icon="calendar" error={!!error} />
        </View>
        {optional && value ? (
          <Pressable onPress={() => onChange(null)} accessibilityRole="button" accessibilityLabel={`Clear ${label}`} style={[styles.input, { width: 50, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 0 }]}>
            <Feather name="x" size={17} color={colors.text2} />
          </Pressable>
        ) : null}
      </View>
      {Platform.OS === 'ios' ? (
        <Sheet visible={open} onClose={() => setOpen(false)} title={label} scroll={false} footer={<Button title="Done" onPress={() => setOpen(false)} />}>
          <DateTimePicker
            value={current}
            mode="date"
            display="inline"
            themeVariant="dark"
            accentColor={colors.accent}
            minimumDate={minimumDate ? toDateObject(minimumDate) : undefined}
            maximumDate={maximumDate ? toDateObject(maximumDate) : undefined}
            onChange={(_e, d) => d && onChange(fromDateObject(d))}
          />
        </Sheet>
      ) : null}
    </Field>
  );
}

export interface Option<T extends string> {
  key: T;
  label: string;
  description?: string;
  icon?: IconName;
}

export function SelectField<T extends string>({ label, hint, error, value, options, onChange, placeholder, style, title }: { label?: string; hint?: string; error?: string | null; value: T | null | undefined; options: Option<T>[]; onChange: (v: T) => void; placeholder?: string; style?: any; title?: string }) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.key === value);
  return (
    <Field label={label} hint={hint} error={error} style={style}>
      <PickerButton label={label} value={selected?.label ?? null} placeholder={placeholder} onPress={() => setOpen(true)} error={!!error} />
      <Sheet visible={open} onClose={() => setOpen(false)} title={title ?? label}>
        {options.map((o) => {
          const active = o.key === value;
          return (
            <Pressable
              key={o.key}
              onPress={() => {
                haptic('selection');
                onChange(o.key);
                setOpen(false);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={({ pressed }) => [styles.option, pressed && { backgroundColor: 'rgba(255,255,255,0.04)' }]}
            >
              {o.icon ? <Feather name={o.icon} size={17} color={active ? colors.accent : colors.text2} /> : null}
              <View style={{ flex: 1 }}>
                <Txt v="bodyMedium" c={active ? colors.accent : colors.text}>
                  {o.label}
                </Txt>
                {o.description ? (
                  <Txt v="small" c={colors.text2}>
                    {o.description}
                  </Txt>
                ) : null}
              </View>
              {active ? <Feather name="check" size={18} color={colors.accent} /> : null}
            </Pressable>
          );
        })}
      </Sheet>
    </Field>
  );
}

export function ToggleRow({ label, hint, value, onChange, disabled }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <View style={[styles.toggle, disabled && { opacity: 0.5 }]}>
      <View style={{ flex: 1, paddingRight: space.md }}>
        <Txt v="bodyMedium">{label}</Txt>
        {hint ? (
          <Txt v="small" c={colors.text2} style={{ marginTop: 2 }}>
            {hint}
          </Txt>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={(v) => {
          haptic('selection');
          onChange(v);
        }}
        disabled={disabled}
        trackColor={{ true: colors.accent, false: 'rgba(255,255,255,0.12)' }}
        thumbColor={Platform.OS === 'android' ? (value ? '#F5F5F7' : '#9299A8') : undefined}
        ios_backgroundColor="rgba(255,255,255,0.12)"
        accessibilityLabel={label}
      />
    </View>
  );
}

export function SegmentField<T extends string>({ label, hint, value, options, onChange }: { label?: string; hint?: string; value: T; options: { key: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <Field label={label} hint={hint}>
      <Segmented options={options} value={value} onChange={onChange} />
    </Field>
  );
}

const FREQS: Frequency[] = ['once', 'weekly', 'biweekly', 'twice_monthly', 'monthly', 'quarterly', 'semiannually', 'annually', 'custom'];

/** Frequency, next date, optional end date and custom details for a recurring schedule. */
export function ScheduleFields({ value, onChange, dateLabel = 'Next date', allowOnce = true, showEnd = true, frequencies }: { value: Schedule; onChange: (s: Schedule) => void; dateLabel?: string; allowOnce?: boolean; showEnd?: boolean; frequencies?: Frequency[] }) {
  const list = (frequencies ?? FREQS).filter((f) => allowOnce || f !== 'once');
  return (
    <View>
      <SelectField label="Frequency" value={value.frequency} options={list.map((f) => ({ key: f, label: FREQUENCY_LABELS[f] }))} onChange={(f) => onChange({ ...value, frequency: f })} />
      {value.frequency === 'twice_monthly' ? (
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <NumberField style={{ flex: 1 }} label="First day" value={value.daysOfMonth?.[0] ?? 1} onChange={(n) => onChange({ ...value, daysOfMonth: [Math.min(31, Math.max(1, n ?? 1)), value.daysOfMonth?.[1] ?? 15] })} />
          <NumberField style={{ flex: 1 }} label="Second day" hint="31 = last day" value={value.daysOfMonth?.[1] ?? 15} onChange={(n) => onChange({ ...value, daysOfMonth: [value.daysOfMonth?.[0] ?? 1, Math.min(31, Math.max(1, n ?? 15))] })} />
        </View>
      ) : null}
      {value.frequency === 'custom' ? (
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <NumberField style={{ flex: 1 }} label="Every" value={value.interval ?? 1} onChange={(n) => onChange({ ...value, interval: Math.max(1, n ?? 1) })} />
          <SelectField style={{ flex: 1.4 }} label="Unit" value={value.unit ?? 'month'} options={[{ key: 'day', label: 'Days' }, { key: 'week', label: 'Weeks' }, { key: 'month', label: 'Months' }, { key: 'year', label: 'Years' }]} onChange={(u) => onChange({ ...value, unit: u })} />
        </View>
      ) : null}
      <DateField label={value.frequency === 'once' ? 'Date' : dateLabel} hint={value.frequency === 'monthly' && Number(value.start.slice(8)) > 28 ? 'In shorter months this falls on the last day of the month.' : undefined} value={value.start} onChange={(d) => d && onChange({ ...value, start: d })} />
      {showEnd && value.frequency !== 'once' ? <DateField label="Ends on" optional hint="Optional" value={value.end ?? null} onChange={(d) => onChange({ ...value, end: d })} minimumDate={value.start} /> : null}
    </View>
  );
}

export function FormSection({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: space.md }}>
      {title ? (
        <Txt v="label" c={colors.muted} style={{ marginBottom: space.md, marginTop: space.sm }}>
          {title}
        </Txt>
      ) : null}
      {children}
    </View>
  );
}

export function Disclosure({ title, children, initiallyOpen = false }: { title: string; children: React.ReactNode; initiallyOpen?: boolean }) {
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <View style={{ marginBottom: space.md }}>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.disclosure}>
        <Txt v="smallMedium" c={colors.accent}>
          {title}
        </Txt>
        <Feather name={open ? 'chevron-up' : 'chevron-down'} size={16} color={colors.accent} />
      </Pressable>
      {open ? <View style={{ marginTop: space.md }}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 50, borderRadius: radius.md, backgroundColor: colors.elevated, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.glassBorder, paddingHorizontal: space.lg, color: colors.text, fontFamily: fonts.regular, fontSize: 16 },
  inputError: { borderColor: colors.negative, borderWidth: 1 },
  moneyWrap: { flexDirection: 'row', alignItems: 'center' },
  moneyInput: { flex: 1, color: colors.text, fontFamily: fonts.medium, fontSize: 17, marginLeft: 6, paddingVertical: 12, fontVariant: ['tabular-nums'] },
  picker: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  option: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 13, paddingHorizontal: 4, borderRadius: radius.sm, minHeight: 48 },
  toggle: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, minHeight: 52 },
  disclosure: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 6, alignSelf: 'flex-start' },
});
