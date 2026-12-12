import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Badge, Card, Divider, EmptyState, IconButton, ListRow, Section, Txt } from '../../ui/core';
import { colors, space } from '../../theme/tokens';
import { useData } from '../../state/store';
import { useFormat } from '../../state/derived';
import { ASSET_LABELS } from '../../state/labels';

export default function Assets() {
  const data = useData();
  const fmt = useFormat();
  return (
    <Screen back title="Assets" subtitle="Things you own beyond your account balances." right={<IconButton name="plus" label="Add asset" filled onPress={() => router.push('/assets/edit')} />}>
      {data.assets.length ? (
        <Card padded={false} style={{ paddingHorizontal: space.lg }}>
          {data.assets.map((a, i) => {
            const change = a.purchaseValue ? a.value - a.purchaseValue : null;
            return (
              <View key={a.id}>
                {i ? <Divider /> : null}
                <ListRow
                  icon={a.type === 'vehicle' ? 'truck' : a.type === 'real_estate' ? 'home' : a.type === 'crypto' ? 'hexagon' : 'trending-up'}
                  title={a.name}
                  subtitle={
                    <View style={{ flexDirection: 'row', gap: 4, marginTop: 3, flexWrap: 'wrap', alignItems: 'center' }}>
                      <Badge tone="neutral" label={ASSET_LABELS[a.type]} small icon={null} />
                      {a.accountId ? <Badge tone="info" icon="link" label="Inside an account" small /> : null}
                      <Txt v="caption" c={colors.muted}>Valued {fmt.short(a.valuationDate)}</Txt>
                    </View>
                  }
                  value={fmt.money(a.value, { cents: false })}
                  meta={change != null ? `${change >= 0 ? '+' : ''}${fmt.money(change, { cents: false })}` : undefined}
                  onPress={() => router.push({ pathname: '/assets/edit', params: { id: a.id } })}
                />
              </View>
            );
          })}
        </Card>
      ) : (
        <EmptyState icon="home" title="No assets recorded" body="Add property, vehicles or investment holdings to see your full net worth." action="Add asset" onAction={() => router.push('/assets/edit')} />
      )}
      <Section title="Notes">
        <Txt v="small" c={colors.text2}>
          Values are what you enter; nothing is fetched from markets. Holdings marked as inside an account are already part of that account’s balance and are not counted twice in net worth.
        </Txt>
      </Section>
    </Screen>
  );
}
