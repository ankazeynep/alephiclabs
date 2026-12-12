import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Badge, Card, Divider, ListRow, Note, Section, Txt } from '../../ui/core';
import { MoneyField, NumberField, SelectField, ToggleRow, SegmentField } from '../../ui/fields';
import { colors, space } from '../../theme/tokens';
import { useApp, useData } from '../../state/store';
import { CURRENCIES, NUMBER_FORMATS } from '../../domain/money';
import { DATE_FORMATS, weekdayName } from '../../domain/dates';
import { HORIZON_OPTIONS } from '../../domain/defaults';
import { MODE_LABELS } from '../../state/labels';
import type { ForecastMode } from '../../domain/types';
import { BRAND } from '../../config/brand';
import { STORAGE_DESCRIPTION } from '../../storage/openStore';
import { confirm } from '../../lib/confirm';

export default function Settings() {
  const data = useData();
  const ws = useApp((s) => s.workspace);
  const hasPersonal = useApp((s) => s.hasPersonal);
  const p = data.prefs;
  const set = useApp.getState().setPrefs;

  const switchTo = async (target: 'demo' | 'personal') => {
    await useApp.getState().switchWorkspace(target);
    const d = useApp.getState().data;
    router.replace(target === 'personal' && !d?.prefs.setupComplete ? '/onboarding/setup' : '/(tabs)');
  };

  return (
    <Screen back title="Settings">
      <Section title="Workspace" style={{ marginTop: 0 }}>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Txt v="bodyMedium" style={{ flex: 1 }}>
              You are using
            </Txt>
            <Badge tone={ws === 'demo' ? 'accent' : 'accent2'} label={ws === 'demo' ? 'Demo data' : 'My finances'} />
          </View>
          <Txt v="small" c={colors.text2} style={{ marginTop: 6 }}>
            {ws === 'demo' ? 'A fictional household. Changes here never touch your own data.' : 'Your own plan, stored on this device.'}
          </Txt>
          <Divider style={{ marginVertical: space.md }} />
          {ws === 'demo' ? (
            <ListRow dense icon="user" title={hasPersonal ? 'Switch to my finances' : 'Start my own plan'} onPress={() => switchTo('personal')} />
          ) : (
            <ListRow dense icon="play-circle" title="Explore the demo" onPress={() => switchTo('demo')} />
          )}
          {ws === 'demo' ? (
            <ListRow
              dense
              icon="rotate-ccw"
              title="Reset demo data"
              subtitle="Restore the original demo, dated from today"
              onPress={async () => {
                if (await confirm('Reset demo?', 'All changes made to the demo are discarded.', 'Reset', true)) await useApp.getState().restoreDemo();
              }}
            />
          ) : null}
        </Card>
      </Section>

      <Section title="Safety and spending">
        <Card>
          <MoneyField label="Minimum cash reserve" hint="Forecasts and the simulator warn before available cash drops below this." value={p.minReserve} onChange={(v) => set({ minReserve: v ?? 0 })} />
          <MoneyField label="Everyday essentials per month" hint="Groceries, fuel and other unscheduled essentials." value={p.everydayEssential} onChange={(v) => set({ everydayEssential: v ?? 0 })} />
          <MoneyField label="Everyday extras per month" value={p.everydayDiscretionary} onChange={(v) => set({ everydayDiscretionary: v ?? 0 })} />
          <SelectField label="Everyday spending leaves on" hint="The forecast deducts a week of everyday spending on this day." value={String(p.everydayWeekday)} options={Array.from({ length: 7 }, (_, i) => ({ key: String(i), label: weekdayName(i, true) }))} onChange={(v) => set({ everydayWeekday: Number(v) })} style={{ marginBottom: 0 }} />
        </Card>
      </Section>

      <Section title="Forecast">
        <Card>
          <SelectField label="Default horizon" value={p.horizon} options={HORIZON_OPTIONS.map((h) => ({ key: h.key, label: h.label }))} onChange={(horizon) => set({ horizon })} />
          <SegmentField label="Default assumptions" value={p.forecastMode} options={(['conservative', 'base', 'optimistic'] as ForecastMode[]).map((k) => ({ key: k, label: MODE_LABELS[k] }))} onChange={(forecastMode) => set({ forecastMode })} />
          <ToggleRow label="Count expected income in conservative mode" value={p.includeExpectedInConservative} onChange={(includeExpectedInConservative) => set({ includeExpectedInConservative })} />
          <NumberField label="Month starts on day" hint="For budgets and monthly reports, e.g. your payday." value={p.monthStartDay} onChange={(n) => set({ monthStartDay: Math.min(28, Math.max(1, n ?? 1)) })} style={{ marginTop: space.md, marginBottom: 0 }} />
        </Card>
      </Section>

      <Section title="Affordability rules" subtitle="How the simulator decides between Comfortable and Affordable.">
        <Card>
          <NumberField label="Comfortable buffer: share of normal low point" suffix="%" value={Math.round(p.affordability.comfortableShareOfBaseline * 100)} onChange={(n) => set({ affordability: { ...p.affordability, comfortableShareOfBaseline: Math.min(100, Math.max(0, n ?? 0)) / 100 } })} hint="After the purchase, the lowest available cash must stay at least this share of what it would be without it." />
          <NumberField label="Comfortable buffer: months of essentials" decimals={2} value={p.affordability.comfortableEssentialMonths} onChange={(n) => set({ affordability: { ...p.affordability, comfortableEssentialMonths: Math.max(0, n ?? 0) } })} />
          <NumberField label="Minimum months evaluated" value={p.affordability.minHorizonMonths} onChange={(n) => set({ affordability: { ...p.affordability, minHorizonMonths: Math.min(36, Math.max(3, n ?? 12)) } })} style={{ marginBottom: 0 }} />
        </Card>
      </Section>

      <Section title="Region">
        <Card>
          <SelectField label="Currency" hint="Changing the currency relabels amounts. It does not convert them: no exchange rates are used." value={p.currency} options={CURRENCIES.map((c) => ({ key: c.code, label: `${c.code} · ${c.name}` }))} onChange={async (currency) => { if (currency !== p.currency && (await confirm('Change currency?', 'Existing amounts keep their numbers and are not converted.', 'Change'))) set({ currency }); }} />
          <SelectField label="Number format" value={p.numberFormat} options={NUMBER_FORMATS} onChange={(numberFormat) => set({ numberFormat })} />
          <SelectField label="Date format" value={p.dateFormat} options={DATE_FORMATS} onChange={(dateFormat) => set({ dateFormat })} style={{ marginBottom: 0 }} />
        </Card>
      </Section>

      <Section title="Privacy and display">
        <Card>
          <ToggleRow label="Hide balances" hint="Masks amounts on overview screens." value={p.hideBalances} onChange={(hideBalances) => set({ hideBalances })} />
          <ToggleRow label="Reduce transparency" hint="Replaces blur with solid surfaces." value={p.reduceTransparency} onChange={(reduceTransparency) => set({ reduceTransparency })} />
          <ToggleRow label="Haptic feedback" value={p.haptics} onChange={(haptics) => set({ haptics })} />
        </Card>
        <Note style={{ marginTop: space.sm }}>This prototype has no passcode or biometric lock and does not send notifications.</Note>
      </Section>

      <Section title="Data">
        <Card padded={false} style={{ paddingHorizontal: space.lg }}>
          <ListRow icon="download" title="Export and import" subtitle="Backups, CSV files and data reset" onPress={() => router.push('/settings/data')} />
          {ws === 'personal' ? (
            <>
              <Divider />
              <ListRow icon="compass" title="Run guided setup again" onPress={() => { set({ setupComplete: false }); router.push('/onboarding/setup'); }} />
            </>
          ) : null}
        </Card>
      </Section>

      <Section title="About">
        <Card>
          <Txt v="section">{BRAND.name}</Txt>
          <Txt v="caption" c={colors.text2}>Version {BRAND.version}</Txt>
          <Txt v="small" c={colors.text2} style={{ marginTop: space.md }}>{BRAND.disclaimer}</Txt>
          <Txt v="small" c={colors.text2} style={{ marginTop: space.md }}>{BRAND.storageNotice}</Txt>
          <Txt v="caption" c={colors.muted} style={{ marginTop: space.md }}>Storage: {STORAGE_DESCRIPTION}</Txt>
        </Card>
      </Section>
    </Screen>
  );
}
