import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Screen } from '../../ui/Screen';
import { Card, Chip, Divider, EmptyState, Txt } from '../../ui/core';
import { VerdictBadge } from '../../ui/finance';
import { colors, space } from '../../theme/tokens';
import { useData } from '../../state/store';
import { useFormat, useToday } from '../../state/derived';
import { simulationVerdict } from '../../state/simulations';
import { METHOD_LABELS } from '../../domain/purchase';

/** Side-by-side comparison of saved simulations (up to three at once). */
export default function CompareSimulations() {
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const sims = data.simulations;
  const [picked, setPicked] = useState<string[]>(sims.slice(0, 3).map((s) => s.id));
  if (sims.length < 2) return <Screen back title="Compare"><EmptyState icon="columns" title="Save at least two simulations" body="Then compare them side by side here." /></Screen>;
  const chosen = sims.filter((s) => picked.includes(s.id));
  const rows: { label: string; get: (i: number) => string }[] = [];
  const results = chosen.map((s) => simulationVerdict(data, s, today));
  rows.push({ label: 'Price', get: (i) => fmt.money(chosen[i].input.price ?? 0, { always: true, cents: false }) });
  rows.push({ label: 'Payment', get: (i) => METHOD_LABELS[chosen[i].input.method] });
  rows.push({ label: 'Total cost', get: (i) => (results[i].plan.financingCost == null ? 'Unknown' : fmt.money(results[i].plan.price + results[i].plan.financingCost, { always: true, cents: false })) });
  rows.push({ label: 'Per period', get: (i) => (results[i].plan.periodicPayment ? `${fmt.money(results[i].plan.periodicPayment!, { always: true, cents: false })} ${results[i].plan.periodicLabel}` : '—') });
  rows.push({ label: 'Lowest available', get: (i) => fmt.money(results[i].purchaseFacts.availableMin, { cents: false }) });
  rows.push({ label: 'Below reserve from', get: (i) => (results[i].purchaseFacts.reserveStart ? fmt.short(results[i].purchaseFacts.reserveStart!) : 'Never') });
  rows.push({ label: 'Last payment', get: (i) => fmt.short(results[i].plan.lastPaymentDate) });

  const colW = 128;
  return (
    <Screen back title="Compare simulations" subtitle="Each is evaluated on its own against today’s forecast.">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.lg }}>
        {sims.map((s) => (
          <Chip key={s.id} label={s.name} active={picked.includes(s.id)} onPress={() => setPicked(picked.includes(s.id) ? picked.filter((x) => x !== s.id) : [...picked, s.id].slice(-3))} />
        ))}
      </View>
      <Card padded={false}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ padding: space.lg }}>
            <View style={{ flexDirection: 'row' }}>
              <View style={{ width: 120 }} />
              {chosen.map((s, i) => (
                <View key={s.id} style={{ width: colW, paddingRight: space.sm }}>
                  <Txt v="smallMedium" numberOfLines={2}>
                    {s.name}
                  </Txt>
                  <View style={{ marginTop: 6, alignSelf: 'flex-start' }}>
                    <VerdictBadge verdict={results[i].verdict} small />
                  </View>
                </View>
              ))}
            </View>
            {rows.map((row) => (
              <View key={row.label}>
                <Divider style={{ marginVertical: space.sm }} />
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Txt v="small" c={colors.text2} style={{ width: 120 }}>
                    {row.label}
                  </Txt>
                  {chosen.map((s, i) => (
                    <Txt key={s.id} v="num" style={{ width: colW, paddingRight: space.sm }} numberOfLines={2}>
                      {row.get(i)}
                    </Txt>
                  ))}
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      </Card>
      <Txt v="caption" c={colors.muted} style={{ marginTop: space.md }}>
        Simulations are not combined: buying more than one would have a larger effect than any single result shows. Use Scenario Lab to test several changes together.
      </Txt>
    </Screen>
  );
}
