import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Badge, Button, Card, KeyValue, Note, Txt } from '../../ui/core';
import { VerdictBadge } from '../../ui/finance';
import { colors, space } from '../../theme/tokens';
import { useData } from '../../state/store';
import { useFormat, useToday } from '../../state/derived';
import { useDraft } from '../../state/simDraft';
import { dataExcludingSimulation } from '../../state/simulations';
import { compareStrategies, StrategyRow } from '../../domain/purchase';

export default function Strategies() {
  const all = useData();
  const today = useToday();
  const fmt = useFormat();
  const input = useDraft((s) => s.input);
  const simId = useDraft((s) => s.simulationId);
  const saved = all.simulations.find((s) => s.id === simId);
  const data = dataExcludingSimulation(all, saved?.committedAt ? saved.id : null);
  // Computed off the first frame so the screen appears immediately; stale results are ignored.
  const [computed, setComputed] = useState<{ data: typeof data; input: typeof input; today: string; rows: StrategyRow[] } | null>(null);
  useEffect(() => {
    if (!input) return;
    const t = setTimeout(() => setComputed({ data, input, today, rows: compareStrategies(data, input, { today }) }), 30);
    return () => clearTimeout(t);
  }, [data, input, today]);
  const rows = computed && computed.data === data && computed.input === input && computed.today === today ? computed.rows : null;

  if (!input) return null;
  return (
    <Screen back eyebrow={input.name || 'Purchase'} title="Payment strategies" subtitle="The same purchase, paid in different ways or at different times.">
      <Note>
        The recommendation favours the safest verdict, then the lowest total cost, then the earliest finish. A lower monthly payment alone never wins. Interest-free options assume the seller offers them.
      </Note>
      {!rows ? <ActivityIndicator color={colors.accent} style={{ marginTop: space.xxl }} /> : null}
      {rows?.map((row) => (
        <Card key={row.key} style={{ marginTop: space.md, borderWidth: row.recommended ? 1 : 0, borderColor: colors.accent }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <Txt v="section">{row.label}</Txt>
              <Txt v="caption" c={colors.text2}>
                {row.detail}
              </Txt>
            </View>
            <VerdictBadge verdict={row.verdict} small />
          </View>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: space.sm }}>
            {row.recommended ? <Badge tone="accent" icon="award" label="Recommended" small /> : null}
            {row.isCurrent ? <Badge tone="neutral" icon="bookmark" label="Current plan" small /> : null}
          </View>
          <View style={{ marginTop: space.sm }}>
            <KeyValue label="Total cost" value={row.totalCost == null ? 'Unknown' : fmt.money(row.totalCost, { always: true })} />
            {row.financingCost ? <KeyValue label="Financing cost" value={fmt.money(row.financingCost, { always: true })} valueColor={colors.warning} /> : null}
            {row.periodic ? <KeyValue label={`Payment ${row.periodicLabel}`} value={fmt.money(row.periodic, { always: true })} /> : null}
            <KeyValue label="Lowest available cash" value={fmt.money(row.lowestAvailable)} valueColor={row.lowestAvailable < 0 ? colors.warning : colors.text} />
            <KeyValue label="Paid off" value={fmt.date(row.lastPayment, { year: true })} />
          </View>
          {!row.isCurrent ? (
            <Button
              title="Use this strategy"
              small
              variant="secondary"
              style={{ marginTop: space.sm }}
              onPress={() => {
                useDraft.getState().set(row.input, useDraft.getState().simulationId);
                router.back();
              }}
            />
          ) : null}
        </Card>
      ))}
    </Screen>
  );
}
