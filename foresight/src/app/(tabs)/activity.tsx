import React, { useMemo, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Card, Chip, Divider, EmptyState, IconButton, ListRow, Section, Txt } from '../../ui/core';
import { SelectField } from '../../ui/fields';
import { colors, radius, space } from '../../theme/tokens';
import { fonts } from '../../theme/typography';
import { useData } from '../../state/store';
import { useFormat, useToday } from '../../state/derived';
import { accountName, accountOptions, categoryIcon, categoryName } from '../../state/factories';
import type { Transaction } from '../../domain/types';
import { TXN_LABELS, txnSign } from '../../state/labels';
import { relativeDays } from '../../domain/dates';

type Filter = 'all' | 'in' | 'out' | 'moves' | 'scheduled';

export default function Activity() {
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [account, setAccount] = useState<string>('all');
  const [limit, setLimit] = useState(60);

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return data.transactions
      .filter((t) => {
        if (filter === 'scheduled' ? t.status !== 'scheduled' : t.status === 'scheduled' && filter !== 'all') return false;
        if (filter === 'in' && txnSign(t) !== 1) return false;
        if (filter === 'out' && txnSign(t) !== -1) return false;
        if (filter === 'moves' && txnSign(t) !== 0) return false;
        if (account !== 'all' && t.accountId !== account && t.toAccountId !== account) return false;
        if (needle) {
          const hay = `${t.description} ${t.notes ?? ''} ${categoryName(data, t.categoryId)} ${t.tags.join(' ')} ${(t.amount / 100).toFixed(2)}`.toLowerCase();
          if (!hay.includes(needle)) return false;
        }
        return true;
      })
      .sort((a, b) => (a.date === b.date ? (a.createdAt < b.createdAt ? 1 : -1) : a.date < b.date ? 1 : -1));
  }, [data, q, filter, account]);

  const scheduled = list.filter((t) => t.status === 'scheduled');
  const done = list.filter((t) => t.status === 'completed').slice(0, limit);
  const groups: { date: string; items: Transaction[] }[] = [];
  for (const t of done) {
    const g = groups[groups.length - 1];
    if (g && g.date === t.date) g.items.push(t);
    else groups.push({ date: t.date, items: [t] });
  }

  const row = (t: Transaction) => {
    const s = txnSign(t);
    const color = s > 0 ? colors.positive : colors.text;
    const sub = t.type === 'transfer' || t.type === 'savings_transfer' || t.type === 'investment_contribution' || (t.type === 'debt_payment' && t.toAccountId) ? `${accountName(data, t.accountId)} → ${accountName(data, t.toAccountId)}` : `${categoryName(data, t.categoryId)} · ${accountName(data, t.accountId)}`;
    return (
      <ListRow
        key={t.id}
        icon={t.type === 'income' ? 'arrow-down-left' : s === 0 ? 'shuffle' : t.type === 'adjustment' ? 'sliders' : categoryIcon(data, t.categoryId)}
        iconColor={s > 0 ? colors.positive : colors.text2}
        title={t.description || TXN_LABELS[t.type]}
        subtitle={sub}
        value={`${s > 0 ? '+' : s < 0 ? '−' : ''}${fmt.money(Math.abs(t.amount))}`}
        valueColor={color}
        meta={t.link ? 'Matched to plan' : undefined}
        onPress={() => router.push({ pathname: '/transactions/[id]', params: { id: t.id } })}
      />
    );
  };

  return (
    <Screen tab title="Activity" right={<IconButton name="plus" label="Add transaction" filled onPress={() => router.push('/transactions/edit')} />}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }} style={{ marginHorizontal: -space.xl, paddingHorizontal: space.xl, marginBottom: space.lg }}>
        <Chip icon="briefcase" label="Accounts" onPress={() => router.push('/accounts')} />
        <Chip icon="arrow-down-left" label="Income" onPress={() => router.push('/income')} />
        <Chip icon="file-text" label="Bills" onPress={() => router.push({ pathname: '/recurring', params: { kind: 'bill' } })} />
        <Chip icon="repeat" label="Subscriptions" onPress={() => router.push({ pathname: '/recurring', params: { kind: 'subscription' } })} />
        <Chip icon="credit-card" label="Debts" onPress={() => router.push('/debts')} />
        <View style={{ width: space.xl }} />
      </ScrollView>

      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.elevated, borderRadius: radius.md, paddingHorizontal: space.md, borderWidth: 0.5, borderColor: colors.glassBorder }}>
        <IconButton name="search" label="Search" size={16} color={colors.muted} onPress={() => {}} />
        <TextInput value={q} onChangeText={setQ} placeholder="Search description, category, amount" placeholderTextColor={colors.muted} style={{ flex: 1, color: colors.text, fontFamily: fonts.regular, fontSize: 15, paddingVertical: 12 }} accessibilityLabel="Search transactions" keyboardAppearance="dark" returnKeyType="search" />
        {q ? <IconButton name="x" label="Clear search" size={16} color={colors.muted} onPress={() => setQ('')} /> : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }} style={{ marginTop: space.md, marginHorizontal: -space.xl, paddingHorizontal: space.xl }}>
        {(
          [
            ['all', 'All'],
            ['in', 'Money in'],
            ['out', 'Money out'],
            ['moves', 'Transfers'],
            ['scheduled', 'Scheduled'],
          ] as [Filter, string][]
        ).map(([k, l]) => (
          <Chip key={k} label={l} active={filter === k} onPress={() => setFilter(k)} />
        ))}
        <View style={{ width: space.xl }} />
      </ScrollView>
      {data.accounts.length > 1 ? <SelectField style={{ marginTop: space.md, marginBottom: 0 }} value={account} options={[{ key: 'all', label: 'All accounts' }, ...accountOptions(data, () => true, false)]} onChange={setAccount} title="Account" /> : null}

      {scheduled.length && filter !== 'moves' ? (
        <Section title="Scheduled" subtitle="Planned payments that have not happened yet. They are part of the forecast.">
          <Card padded={false} style={{ paddingHorizontal: space.lg }}>
            {scheduled
              .slice()
              .reverse()
              .map((t, i) => (
                <View key={t.id}>
                  {i ? <Divider /> : null}
                  {row(t)}
                </View>
              ))}
          </Card>
        </Section>
      ) : null}

      {filter !== 'scheduled' ? (
        groups.length ? (
          groups.map((g) => (
            <View key={g.date} style={{ marginTop: space.xl }}>
              <Txt v="label" c={colors.muted} style={{ marginBottom: space.sm }}>
                {g.date === today ? 'Today' : relativeDays(g.date, today) === 'Yesterday' ? 'Yesterday' : fmt.date(g.date, { weekday: true })}
              </Txt>
              <Card padded={false} style={{ paddingHorizontal: space.lg }}>
                {g.items.map((t, i) => (
                  <View key={t.id}>
                    {i ? <Divider /> : null}
                    {row(t)}
                  </View>
                ))}
              </Card>
            </View>
          ))
        ) : (
          <EmptyState icon="list" title={q || filter !== 'all' ? 'No matching transactions' : 'No transactions yet'} body={q || filter !== 'all' ? 'Try a different search or filter.' : 'Record spending and income here, or mark scheduled bills as paid from Home.'} action={!q ? 'Add transaction' : undefined} onAction={() => router.push('/transactions/edit')} />
        )
      ) : null}
      {list.filter((t) => t.status === 'completed').length > limit && filter !== 'scheduled' ? <Chip label="Show more" onPress={() => setLimit(limit + 100)} /> : null}
    </Screen>
  );
}
