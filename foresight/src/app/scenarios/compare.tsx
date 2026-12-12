import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Screen } from '../../ui/Screen';
import { Card, Chip, Divider, EmptyState, Txt } from '../../ui/core';
import { Legend, LineChart } from '../../charts';
import { colors, space } from '../../theme/tokens';
import { useData } from '../../state/store';
import { memo, useFormat, useToday } from '../../state/derived';
import { compareScenario } from '../../domain/scenario';

export default function CompareScenarios() {
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const [picked, setPicked] = useState<string[]>(data.scenarios.slice(0, 3).map((s) => s.id));
  if (data.scenarios.length < 2) return <Screen back title="Compare scenarios"><EmptyState icon="sliders" title="Save at least two scenarios" body="Then compare them side by side." /></Screen>;
  const chosen = data.scenarios.filter((s) => picked.includes(s.id)).map((s) => ({ s, r: memo(data, `scn:${s.id}:${s.updatedAt}:${today}:cmp`, () => compareScenario(data, { ...s, horizonMonths: 12 }, today)) }));
  const palette = [colors.accent, colors.accent2, colors.info];
  const base = chosen[0]?.r.baseline;
  const n = base ? base.days.length : 0;
  const idx = Array.from({ length: n }, (_, i) => i).filter((i) => i % 3 === 0 || i === n - 1);
  const rows: { label: string; get: (k: number) => string }[] = [
    { label: 'Cash in 12 months', get: (k) => fmt.money(chosen[k].r.scenario.metrics.endLiquid, { cents: false }) },
    { label: 'vs. plan', get: (k) => `${chosen[k].r.cashFlowChange >= 0 ? '+' : ''}${fmt.money(chosen[k].r.cashFlowChange, { cents: false })}` },
    { label: 'Lowest point', get: (k) => fmt.money(chosen[k].r.scenario.metrics.liquid.min, { cents: false }) },
    { label: 'Funding gap', get: (k) => (chosen[k].r.scenario.metrics.liquid.firstBreach ? fmt.short(chosen[k].r.scenario.metrics.liquid.firstBreach!) : 'None') },
    { label: 'Below reserve', get: (k) => (chosen[k].r.scenario.metrics.available.firstBreach ? fmt.short(chosen[k].r.scenario.metrics.available.firstBreach!) : 'Never') },
    { label: 'Net worth change', get: (k) => fmt.money(chosen[k].r.netWorthChange ?? 0, { cents: false }) },
  ];
  return (
    <Screen back title="Compare scenarios" subtitle="All compared over 12 months.">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.lg }}>
        {data.scenarios.map((s) => (
          <Chip key={s.id} label={s.name} active={picked.includes(s.id)} onPress={() => setPicked(picked.includes(s.id) ? picked.filter((x) => x !== s.id) : [...picked, s.id].slice(-3))} />
        ))}
      </View>
      {base && !fmt.hidden ? (
        <Card>
          <LineChart
            series={[{ key: 'plan', values: idx.map((i) => base.days[i].low / 100), color: colors.text2, dashed: true, label: 'Plan' }, ...chosen.map((c, k) => ({ key: c.s.id, values: idx.map((i) => (c.r.scenario.days[i]?.low ?? 0) / 100), color: palette[k], label: c.s.name.slice(0, 12) }))]}
            labels={idx.map((i) => fmt.short(base.days[i].date))}
            height={200}
            formatValue={(v) => fmt.money(Math.round(v * 100), { cents: false })}
            accessibilityLabel={`Liquid cash for ${chosen.length} scenarios compared with your plan.`}
          />
          <Legend items={[{ label: 'Current plan', color: colors.text2, dashed: true }, ...chosen.map((c, k) => ({ label: c.s.name, color: palette[k] }))]} />
        </Card>
      ) : null}
      <Card padded={false} style={{ marginTop: space.md }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ padding: space.lg }}>
            <View style={{ flexDirection: 'row' }}>
              <View style={{ width: 120 }} />
              {chosen.map((c, k) => (
                <Txt key={c.s.id} v="smallMedium" c={palette[k]} style={{ width: 120, paddingRight: space.sm }} numberOfLines={2}>
                  {c.s.name}
                </Txt>
              ))}
            </View>
            {rows.map((row) => (
              <View key={row.label}>
                <Divider style={{ marginVertical: space.sm }} />
                <View style={{ flexDirection: 'row' }}>
                  <Txt v="small" c={colors.text2} style={{ width: 120 }}>
                    {row.label}
                  </Txt>
                  {chosen.map((c, k) => (
                    <Txt key={c.s.id} v="num" style={{ width: 120, paddingRight: space.sm }}>
                      {row.get(k)}
                    </Txt>
                  ))}
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      </Card>
    </Screen>
  );
}
