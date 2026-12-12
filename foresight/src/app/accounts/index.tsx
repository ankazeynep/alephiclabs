import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Card, Divider, EmptyState, IconButton, KeyValue, ListRow, Section, Txt } from '../../ui/core';
import { colors, space } from '../../theme/tokens';
import { useData } from '../../state/store';
import { useBalances, useFormat, usePosition } from '../../state/derived';
import { ACCOUNT_TYPE_ICONS, ACCOUNT_TYPE_LABELS } from '../../domain/defaults';
import { availableCredit, isLiquidAccount } from '../../domain/balances';
import type { Account } from '../../domain/types';

export default function Accounts() {
  const data = useData();
  const fmt = useFormat();
  const balances = useBalances();
  const pos = usePosition();
  const active = data.accounts.filter((a) => !a.archived);
  const groups: { title: string; items: Account[] }[] = [
    { title: 'Cash and bank', items: active.filter(isLiquidAccount) },
    { title: 'Credit cards', items: active.filter((a) => a.type === 'credit_card') },
    { title: 'Investments and other', items: active.filter((a) => !isLiquidAccount(a) && a.type !== 'credit_card') },
  ];
  const archived = data.accounts.filter((a) => a.archived);

  return (
    <Screen back title="Accounts" right={<IconButton name="plus" label="Add account" filled onPress={() => router.push('/accounts/edit')} />}>
      {active.length ? (
        <Card>
          <KeyValue label="Liquid cash" value={fmt.money(pos.liquid)} strong />
          <KeyValue label="Set aside for goals" hint="Allocated to goals or held in earmarked accounts" value={fmt.money(pos.protected)} valueColor={colors.accent} />
          <KeyValue label="Minimum reserve" value={fmt.money(pos.reserve)} valueColor={colors.warning} />
          <KeyValue label="Available to spend" value={fmt.money(pos.available)} valueColor={pos.available < 0 ? colors.negative : colors.accent2} strong />
        </Card>
      ) : (
        <EmptyState icon="briefcase" title="No accounts yet" body="Add the accounts you pay from and save into. Balances are entered manually." action="Add account" onAction={() => router.push('/accounts/edit')} />
      )}
      {groups.filter((g) => g.items.length).map((g) => (
        <Section key={g.title} title={g.title}>
          <Card padded={false} style={{ paddingHorizontal: space.lg }}>
            {g.items.map((a, i) => {
              const bal = balances[a.id] ?? 0;
              const credit = availableCredit(a, bal);
              return (
                <View key={a.id}>
                  {i ? <Divider /> : null}
                  <ListRow
                    icon={ACCOUNT_TYPE_ICONS[a.type] as any}
                    title={a.name}
                    subtitle={[ACCOUNT_TYPE_LABELS[a.type], a.institution, a.earmarked ? 'Set aside' : null, credit != null ? `${fmt.money(credit, { cents: false })} credit available` : null].filter(Boolean).join(' · ')}
                    value={fmt.money(bal)}
                    valueColor={bal < 0 ? colors.negative : colors.text}
                    onPress={() => router.push({ pathname: '/accounts/[id]', params: { id: a.id } })}
                  />
                </View>
              );
            })}
          </Card>
        </Section>
      ))}
      {archived.length ? (
        <Section title="Archived">
          <Card padded={false} style={{ paddingHorizontal: space.lg }}>
            {archived.map((a) => (
              <ListRow key={a.id} title={a.name} subtitle="Hidden from totals" onPress={() => router.push({ pathname: '/accounts/[id]', params: { id: a.id } })} />
            ))}
          </Card>
        </Section>
      ) : null}
      <Txt v="caption" c={colors.muted} style={{ marginTop: space.xl }}>
        Credit limits are never counted as money you have. Card balances are debts.
      </Txt>
    </Screen>
  );
}
