import React, { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Badge, Card, Divider, EmptyState, IconButton, KeyValue, ListRow, Section, Segmented, Txt } from '../../ui/core';
import { colors, space } from '../../theme/tokens';
import { useData } from '../../state/store';
import { useFormat, useToday } from '../../state/derived';
import { describeSchedule, monthlyEquivalent, nextOccurrence } from '../../domain/schedule';
import { categoryIcon, categoryName } from '../../state/factories';
import { roundMinor } from '../../domain/money';

type Kind = 'all' | 'bill' | 'subscription';

export default function Recurring() {
  const params = useLocalSearchParams<{ kind?: Kind }>();
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const [kind, setKind] = useState<Kind>(params.kind ?? 'all');
  const list = data.obligations.filter((o) => kind === 'all' || (kind === 'subscription' ? o.kind === 'subscription' : o.kind !== 'subscription'));
  const active = list.filter((o) => o.active);
  const monthly = roundMinor(active.reduce((s, o) => s + monthlyEquivalent(o.amount, o.schedule), 0));
  const essential = roundMinor(active.filter((o) => o.essential).reduce((s, o) => s + monthlyEquivalent(o.amount, o.schedule), 0));
  const sorted = list.slice().sort((a, b) => (nextOccurrence(a.schedule, today) ?? '9999') < (nextOccurrence(b.schedule, today) ?? '9999') ? -1 : 1);

  return (
    <Screen back title={kind === 'subscription' ? 'Subscriptions' : kind === 'bill' ? 'Bills' : 'Bills and subscriptions'} right={<IconButton name="plus" label="Add" filled onPress={() => router.push({ pathname: '/recurring/edit', params: { kind: kind === 'subscription' ? 'subscription' : 'bill' } })} />}>
      <Segmented options={[{ key: 'all', label: 'All' }, { key: 'bill', label: 'Bills' }, { key: 'subscription', label: 'Subscriptions' }]} value={kind} onChange={setKind} />
      <Card style={{ marginTop: space.lg }}>
        <KeyValue label="Per month (average)" value={fmt.money(monthly)} strong />
        <KeyValue label="Per year" value={fmt.money(monthly * 12)} />
        <KeyValue label="Essential share" value={fmt.money(essential)} hint="Needed to live; the rest could be cut in a squeeze" />
      </Card>
      <Section title={`${active.length} active`}>
        {sorted.length ? (
          <Card padded={false} style={{ paddingHorizontal: space.lg }}>
            {sorted.map((o, i) => {
              const next = nextOccurrence(o.schedule, today);
              return (
                <View key={o.id}>
                  {i ? <Divider /> : null}
                  <ListRow
                    icon={categoryIcon(data, o.categoryId)}
                    title={o.name}
                    disabled={!o.active}
                    subtitle={
                      <View style={{ marginTop: 3, gap: 4 }}>
                        <Txt v="caption" c={colors.muted}>
                          {describeSchedule(o.schedule)} · {categoryName(data, o.categoryId)}
                          {next ? ` · next ${fmt.short(next)}` : ' · ended'}
                        </Txt>
                        <View style={{ flexDirection: 'row', gap: 4, flexWrap: 'wrap' }}>
                          {o.essential ? <Badge tone="neutral" label="Essential" small icon={null} /> : null}
                          {o.variable ? <Badge tone="info" label="Varies" small /> : null}
                          {!o.active ? <Badge tone="neutral" label="Paused" small /> : null}
                        </View>
                      </View>
                    }
                    value={`${fmt.money(o.amount)}${o.variable ? '*' : ''}`}
                    meta={o.schedule.frequency !== 'monthly' && o.schedule.frequency !== 'once' ? `${fmt.money(roundMinor(monthlyEquivalent(o.amount, o.schedule)), { cents: false })}/mo` : undefined}
                    onPress={() => router.push({ pathname: '/recurring/edit', params: { id: o.id } })}
                  />
                </View>
              );
            })}
          </Card>
        ) : (
          <EmptyState icon="repeat" title="Nothing here yet" body="Add rent, utilities, insurance and subscriptions so the forecast knows what is coming." action="Add" onAction={() => router.push({ pathname: '/recurring/edit', params: { kind: kind === 'subscription' ? 'subscription' : 'bill' } })} />
        )}
        {list.some((o) => o.variable) ? <Txt v="caption" c={colors.muted} style={{ marginTop: space.sm }}>* Estimated amount. Conservative forecasts assume 10% more.</Txt> : null}
      </Section>
    </Screen>
  );
}
