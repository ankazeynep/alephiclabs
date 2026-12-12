import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Badge, Card, Divider, EmptyState, IconButton, KeyValue, ListRow, Section, Txt } from '../../ui/core';
import { colors, space } from '../../theme/tokens';
import { useData } from '../../state/store';
import { memo, useFormat, useToday } from '../../state/derived';
import { describeSchedule, nextOccurrence } from '../../domain/schedule';
import { missingIncome, monthlyIncomeEstimate } from '../../domain/planning';
import { incomeAmountOn } from '../../domain/forecast';
import type { Certainty } from '../../domain/types';

const CERTAINTY: Record<Certainty, { tone: 'positive' | 'info' | 'warning'; label: string; hint: string }> = {
  confirmed: { tone: 'positive', label: 'Confirmed', hint: 'Contracted or reliably paid. Included in every forecast.' },
  expected: { tone: 'info', label: 'Expected', hint: 'Likely but not guaranteed. Excluded from conservative forecasts.' },
  uncertain: { tone: 'warning', label: 'Uncertain', hint: 'Possible. Only included in optimistic forecasts.' },
};

export default function Income() {
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const missing = memo(data, `missing:${today}`, () => missingIncome(data, today));
  const confirmed = monthlyIncomeEstimate(data, 'confirmed');
  const expected = monthlyIncomeEstimate(data, 'expected');
  const all = monthlyIncomeEstimate(data, 'all');
  return (
    <Screen back title="Income" right={<IconButton name="plus" label="Add income" filled onPress={() => router.push('/income/edit')} />}>
      <Card>
        <KeyValue label="Confirmed per month" value={fmt.money(confirmed)} strong />
        <KeyValue label="Including expected" value={fmt.money(expected)} />
        <KeyValue label="Including uncertain" value={fmt.money(all)} />
        <Txt v="caption" c={colors.muted} style={{ marginTop: space.sm }}>
          Monthly equivalents of each schedule (for example biweekly × 26 ÷ 12).
        </Txt>
      </Card>
      {missing.length ? (
        <Section title="Not recorded yet">
          <Card padded={false} style={{ paddingHorizontal: space.lg }}>
            {missing.map((m) => (
              <ListRow key={`${m.incomeId}${m.date}`} icon="alert-circle" iconColor={colors.warning} title={m.name} subtitle={`Expected ${fmt.date(m.date)}. Past income is not assumed to have arrived.`} value={fmt.money(m.amount)} onPress={() => router.push({ pathname: '/transactions/edit', params: { type: 'income' } })} />
            ))}
          </Card>
        </Section>
      ) : null}
      <Section title="Sources">
        {data.incomes.length ? (
          <Card padded={false} style={{ paddingHorizontal: space.lg }}>
            {data.incomes.map((inc, i) => {
              const next = nextOccurrence(inc.schedule, today);
              const c = CERTAINTY[inc.certainty];
              return (
                <View key={inc.id}>
                  {i ? <Divider /> : null}
                  <ListRow
                    icon="arrow-down-left"
                    iconColor={inc.active ? colors.positive : colors.muted}
                    title={inc.name}
                    disabled={!inc.active}
                    subtitle={
                      <View style={{ marginTop: 3, gap: 4 }}>
                        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                          <Badge tone={c.tone} label={c.label} small />
                          {!inc.active ? <Badge tone="neutral" label="Paused" small /> : null}
                          {inc.changes.some((ch) => ch.effectiveDate > today) ? <Badge tone="accent" icon="trending-up" label="Change ahead" small /> : null}
                        </View>
                        <Txt v="caption" c={colors.muted}>
                          {describeSchedule(inc.schedule)}
                          {next ? ` · next ${fmt.short(next)}` : ''}
                        </Txt>
                      </View>
                    }
                    value={fmt.money(next ? incomeAmountOn(inc, next) : inc.amount)}
                    onPress={() => router.push({ pathname: '/income/edit', params: { id: inc.id } })}
                  />
                </View>
              );
            })}
          </Card>
        ) : (
          <EmptyState icon="arrow-down-left" title="No income yet" body="Add your salary and any other regular income. Mark each as confirmed, expected or uncertain." action="Add income" onAction={() => router.push('/income/edit')} />
        )}
      </Section>
    </Screen>
  );
}
