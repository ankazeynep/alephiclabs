import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Badge, Card, Divider, ListRow, Note, Section, Txt } from '../../ui/core';
import { colors, space } from '../../theme/tokens';
import { useData } from '../../state/store';
import { memo, useFormat, useToday } from '../../state/derived';
import { compareScenario, SCENARIO_TEMPLATES } from '../../domain/scenario';

export default function ScenarioLab() {
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const saved = data.scenarios.slice().sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  return (
    <Screen back eyebrow="Scenario Lab" title="What if…" subtitle="Test life changes against your forecast. Nothing here changes your real plan." right={saved.length > 1 ? <Txt v="smallMedium" c={colors.accent} onPress={() => router.push('/scenarios/compare')}>Compare</Txt> : null}>
      {saved.length ? (
        <Section title="Your scenarios" style={{ marginTop: 0 }}>
          <Card padded={false} style={{ paddingHorizontal: space.lg }}>
            {saved.map((s, i) => {
              const r = memo(data, `scn:${s.id}:${s.updatedAt}:${today}`, () => compareScenario(data, s, today));
              const m = r.scenario.metrics;
              return (
                <View key={s.id}>
                  {i ? <Divider /> : null}
                  <ListRow
                    icon="sliders"
                    title={s.name}
                    subtitle={
                      <View style={{ flexDirection: 'row', gap: 6, marginTop: 3, flexWrap: 'wrap' }}>
                        {m.liquid.firstBreach ? <Badge tone="negative" label={`Gap from ${fmt.short(m.liquid.firstBreach)}`} small /> : m.available.firstBreach ? <Badge tone="warning" label={`Below reserve ${fmt.short(m.available.firstBreach)}`} small /> : <Badge tone="positive" label="Reserve holds" small />}
                        <Txt v="caption" c={colors.muted}>
                          {s.changes.length} change{s.changes.length === 1 ? '' : 's'} · {s.horizonMonths} months
                        </Txt>
                      </View>
                    }
                    value={`${r.cashFlowChange >= 0 ? '+' : ''}${fmt.money(r.cashFlowChange, { cents: false })}`}
                    valueColor={r.cashFlowChange < 0 ? colors.negative : colors.positive}
                    meta="vs. plan"
                    onPress={() => router.push({ pathname: '/scenarios/[id]', params: { id: s.id } })}
                  />
                </View>
              );
            })}
          </Card>
        </Section>
      ) : null}
      <Section title="Start from a template">
        <Card padded={false} style={{ paddingHorizontal: space.lg }}>
          {SCENARIO_TEMPLATES.map((t, i) => (
            <View key={t.key}>
              {i ? <Divider /> : null}
              <ListRow icon={t.icon as any} title={t.title} subtitle={t.description} onPress={() => router.push({ pathname: '/scenarios/[id]', params: { id: 'new', template: t.key } })} />
            </View>
          ))}
        </Card>
      </Section>
      <Note style={{ marginTop: space.lg }}>Template amounts are starting points. Open a scenario to adjust every number.</Note>
    </Screen>
  );
}
