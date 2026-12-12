import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Button, Card, Divider, IconButton, KeyValue, ListRow, Note, Section, Segmented, Txt } from '../../ui/core';
import { NumberField, SelectField, TextField } from '../../ui/fields';
import { ChangeEditor, CHANGE_KINDS, blankChange } from '../../ui/ChangeEditor';
import { Sheet } from '../../ui/Sheet';
import { Legend, LineChart } from '../../charts';
import { colors, space } from '../../theme/tokens';
import { useApp, useData } from '../../state/store';
import { useFormat, useToday } from '../../state/derived';
import { blankScenario } from '../../state/factories';
import { compareScenario, describeChange, SCENARIO_TEMPLATES } from '../../domain/scenario';
import type { Scenario, ScenarioCase, ScenarioChange } from '../../domain/types';
import { newId, nowStamp } from '../../domain/ids';
import { confirm } from '../../lib/confirm';
import { haptic } from '../../lib/haptics';

const CASES: { key: ScenarioCase; label: string }[] = [
  { key: 'conservative', label: 'Conservative' },
  { key: 'base', label: 'Base' },
  { key: 'optimistic', label: 'Optimistic' },
];

export default function ScenarioEditor() {
  const params = useLocalSearchParams<{ id: string; template?: string }>();
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const existing = data.scenarios.find((s) => s.id === params.id);
  const [s, setS] = useState<Scenario>(() => {
    if (existing) return existing;
    const t = SCENARIO_TEMPLATES.find((x) => x.key === params.template);
    const base = blankScenario(t && t.key !== 'custom' ? t.title : 'My scenario');
    return { ...base, template: t?.key, changes: t ? t.build(data, today) : [] };
  });
  const [editing, setEditing] = useState<{ change: ScenarioChange; isNew: boolean } | null>(null);
  const [picking, setPicking] = useState(false);
  const dirty = !existing || JSON.stringify(existing) !== JSON.stringify(s);
  const r = useMemo(() => compareScenario(data, s, today), [data, s, today]);
  const bm = r.baseline.metrics;
  const sm = r.scenario.metrics;
  const step = r.scenario.days.length > 400 ? 3 : r.scenario.days.length > 200 ? 2 : 1;
  const idx = r.scenario.days.map((_, i) => i).filter((i) => i % step === 0 || i === r.scenario.days.length - 1);

  const save = () => {
    useApp.getState().upsert('scenarios', { ...s, updatedAt: nowStamp() });
    haptic('success');
    if (!existing) router.setParams({ id: s.id, template: undefined as any });
  };
  const del = async () => {
    if (!existing) return router.back();
    if (await confirm('Delete scenario?', 'Your real plan is not affected.', 'Delete', true)) {
      useApp.getState().remove('scenarios', s.id);
      router.back();
    }
  };

  return (
    <Screen
      back
      eyebrow="Scenario"
      title={s.name}
      right={<IconButton name="trash-2" label="Delete scenario" color={colors.text2} onPress={del} />}
      footer={<Button title={existing ? (dirty ? 'Save changes' : 'Saved') : 'Save scenario'} icon="bookmark" onPress={save} disabled={!dirty} />}
    >
      <TextField label="Name" value={s.name} onChangeText={(name) => setS({ ...s, name })} />
      <Segmented small options={CASES} value={s.caseType === 'custom' ? 'base' : s.caseType} onChange={(caseType) => setS({ ...s, caseType })} />
      <View style={{ flexDirection: 'row', gap: space.md, marginTop: space.md }}>
        <SelectField style={{ flex: 1 }} label="Horizon" value={String(s.horizonMonths)} options={[3, 6, 12, 24].map((n) => ({ key: String(n), label: `${n} months` }))} onChange={(v) => setS({ ...s, horizonMonths: Number(v) })} />
      </View>

      <Section title="Changes" style={{ marginTop: space.sm }} action="Add" onAction={() => setPicking(true)}>
        <Card padded={false} style={{ paddingHorizontal: space.lg }}>
          {s.changes.length ? (
            s.changes.map((c, i) => (
              <View key={c.id}>
                {i ? <Divider /> : null}
                <ListRow title={describeChange(c, data, (m) => fmt.money(m, { always: true, cents: false }), (d) => fmt.short(d))} onPress={() => setEditing({ change: c, isNew: false })} />
              </View>
            ))
          ) : (
            <ListRow icon="plus" title="Add your first change" onPress={() => setPicking(true)} />
          )}
        </Card>
      </Section>

      <Section title="Result" subtitle={`${CASES.find((c) => c.key === r.mode)?.label} assumptions, compared with your current plan.`}>
        <Card>
          {!fmt.hidden ? (
            <LineChart
              series={[
                { key: 'b', values: idx.map((i) => (r.baseline.days[i]?.low ?? 0) / 100), color: colors.text2, dashed: true, label: 'Plan' },
                { key: 's', values: idx.map((i) => r.scenario.days[i].low / 100), color: colors.accent, label: 'Scenario', width: 2.4 },
              ]}
              labels={idx.map((i) => fmt.short(r.scenario.days[i].date))}
              height={180}
              refs={[{ value: (r.scenario.startingProtected + r.scenario.reserve) / 100, color: colors.warning, label: 'Reserve + set aside' }]}
              formatValue={(v) => fmt.money(Math.round(v * 100))}
              accessibilityLabel={`Liquid cash under the scenario ends at ${fmt.money(sm.endLiquid)}, compared with ${fmt.money(bm.endLiquid)} in your plan.`}
            />
          ) : null}
          <Legend items={[{ label: 'Current plan', color: colors.text2, dashed: true }, { label: 'Scenario', color: colors.accent }]} />
          <Divider style={{ marginVertical: space.md }} />
          <KeyValue label="Cash at the end" value={fmt.money(sm.endLiquid)} hint={`${r.cashFlowChange >= 0 ? '+' : ''}${fmt.money(r.cashFlowChange)} vs. plan`} valueColor={sm.endLiquid < 0 ? colors.negative : colors.text} strong />
          <KeyValue label="Lowest point" value={fmt.money(sm.liquid.min)} hint={fmt.date(sm.liquid.minDate)} valueColor={sm.liquid.min < 0 ? colors.negative : colors.text} />
          <KeyValue label="Funding gap" value={sm.liquid.firstBreach ? `From ${fmt.short(sm.liquid.firstBreach)}` : 'None'} hint={sm.liquid.firstBreach ? `Largest shortfall ${fmt.money(sm.maxGap)}` : undefined} valueColor={sm.liquid.firstBreach ? colors.negative : colors.positive} />
          <KeyValue label="Below reserve" value={sm.available.firstBreach ? `From ${fmt.short(sm.available.firstBreach)}` : 'Never'} valueColor={sm.available.firstBreach ? colors.warning : colors.positive} />
          {sm.available.firstBreach ? <KeyValue label="Back above reserve" value={r.recoveryDate ? fmt.date(r.recoveryDate) : 'Not within this period'} /> : null}
          <KeyValue label="Runway" hint="Until cash runs out under this scenario" value={r.runwayMonths != null ? `${r.runwayMonths} months` : 'Beyond this period'} />
          {r.staticRunwayMonths != null ? <KeyValue label="Cash covers essentials for" hint="Liquid cash ÷ monthly essential spending, with no income" value={`${r.staticRunwayMonths} months`} /> : null}
          <KeyValue label="Net worth change" hint="Compared with your plan over the period" value={r.netWorthChange == null ? '—' : `${r.netWorthChange >= 0 ? '+' : ''}${fmt.money(r.netWorthChange)}`} valueColor={(r.netWorthChange ?? 0) < 0 ? colors.negative : colors.positive} />
          {r.goalContributionChange ? <KeyValue label="Goal contributions" value={`${r.goalContributionChange >= 0 ? '+' : ''}${fmt.money(r.goalContributionChange)}`} /> : null}
        </Card>
        {r.notes.map((n) => (
          <Note key={n} style={{ marginTop: space.sm }}>
            {n}
          </Note>
        ))}
        {bm.liquid.firstBreach && !sm.liquid.firstBreach ? <Note tone="positive" style={{ marginTop: space.sm }}>This scenario removes the funding gap your current plan has.</Note> : null}
      </Section>

      <Sheet visible={picking} onClose={() => setPicking(false)} title="Add a change">
        {CHANGE_KINDS.filter((k) => (k.kind !== 'debt_extra' || data.debts.length) && (k.kind !== 'savings_change' || data.goals.some((g) => g.contribution))).map((k) => (
          <ListRow key={k.kind} title={k.label} onPress={() => { setPicking(false); setEditing({ change: blankChange(k.kind, data, today), isNew: true }); }} />
        ))}
        {data.simulations.length ? (
          <>
            <Txt v="label" c={colors.muted} style={{ marginTop: space.md, marginBottom: space.sm }}>From a saved simulation</Txt>
            {data.simulations.map((sim) => (
              <ListRow key={sim.id} icon="zap" title={sim.name} onPress={() => { setPicking(false); setS({ ...s, changes: [...s.changes, { id: newId('chg_'), kind: 'purchase', input: { ...sim.input, date: sim.input.date < today ? today : sim.input.date } }] }); }} />
            ))}
          </>
        ) : null}
      </Sheet>
      {editing ? (
        <ChangeEditor
          change={editing.change}
          data={data}
          onClose={() => setEditing(null)}
          onSave={(c) => {
            setS({ ...s, changes: editing.isNew ? [...s.changes, c] : s.changes.map((x) => (x.id === c.id ? c : x)) });
            setEditing(null);
          }}
          onDelete={editing.isNew ? undefined : () => { setS({ ...s, changes: s.changes.filter((x) => x.id !== editing.change.id) }); setEditing(null); }}
        />
      ) : null}
    </Screen>
  );
}
