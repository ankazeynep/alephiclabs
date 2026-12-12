import React from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Badge, Button, Card, Divider, Glass, IconButton, KeyValue, ListRow, Note, Section, Txt } from '../../ui/core';
import { colors, gradients, space } from '../../theme/tokens';
import { useApp, useData } from '../../state/store';
import { useBalances, useFormat } from '../../state/derived';
import { ACCOUNT_TYPE_LABELS } from '../../domain/defaults';
import { availableCredit, holdingsForAccount, protectedByAccount, transactionEffect } from '../../domain/balances';
import { categoryName } from '../../state/factories';
import { TXN_LABELS } from '../../state/labels';
import { confirm } from '../../lib/confirm';

export default function AccountDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData();
  const fmt = useFormat();
  const balances = useBalances();
  const a = data.accounts.find((x) => x.id === id);
  if (!a) return <Screen back title="Account"><Note>This account no longer exists.</Note></Screen>;
  const bal = balances[a.id] ?? 0;
  const prot = protectedByAccount(data, balances)[a.id];
  const credit = availableCredit(a, bal);
  const holdings = holdingsForAccount(data.assets, a.id);
  const txns = data.transactions.filter((t) => (t.accountId === a.id || t.toAccountId === a.id) && t.status === 'completed').sort((x, y) => (x.date < y.date ? 1 : -1)).slice(0, 25);
  const goals = data.goals.filter((g) => g.accountId === a.id && !g.archived);

  const del = async () => {
    const n = data.transactions.filter((t) => t.accountId === a.id || t.toAccountId === a.id).length;
    const used = data.incomes.some((x) => x.accountId === a.id) || data.obligations.some((x) => x.accountId === a.id) || data.debts.some((x) => x.paymentAccountId === a.id || x.linkedAccountId === a.id) || goals.length > 0;
    if (used) {
      const ok = await confirm('Archive instead?', 'Income, bills, debts or goals still use this account. Archiving hides it from totals and keeps everything consistent.', 'Archive');
      if (ok) useApp.getState().upsert('accounts', { ...a, archived: true, includeInLiquid: false, includeInNetWorth: false });
      return;
    }
    const ok = await confirm('Delete account?', n ? `Its ${n} transaction${n > 1 ? 's' : ''} will also be deleted.` : 'This cannot be undone.', 'Delete', true);
    if (!ok) return;
    useApp.getState().remove('accounts', a.id);
    router.back();
  };

  return (
    <Screen back eyebrow={ACCOUNT_TYPE_LABELS[a.type]} title={a.name} right={<IconButton name="edit-2" label="Edit account" onPress={() => router.push({ pathname: '/accounts/edit', params: { id: a.id } })} />}>
      <Glass gradient={gradients.hero}>
        <Txt v="label" c={colors.text2}>
          {a.type === 'credit_card' ? 'Balance owed' : 'Current balance'}
        </Txt>
        <Txt v="hero" c={bal < 0 ? colors.negative : colors.text} style={{ marginTop: 4 }}>
          {fmt.money(a.type === 'credit_card' ? Math.abs(bal) : bal)}
        </Txt>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: space.sm, flexWrap: 'wrap' }}>
          {a.includeInLiquid ? <Badge tone="accent2" label="Counts as cash" small /> : <Badge tone="neutral" label="Not counted as cash" small />}
          {!a.includeInNetWorth ? <Badge tone="neutral" label="Excluded from net worth" small /> : null}
          {a.earmarked ? <Badge tone="accent" icon="lock" label="Set aside" small /> : null}
          {a.archived ? <Badge tone="neutral" label="Archived" small /> : null}
        </View>
        <Button title="Update balance" icon="refresh-cw" small variant="secondary" style={{ marginTop: space.lg, alignSelf: 'flex-start' }} onPress={() => router.push({ pathname: '/balance', params: { accountId: a.id } })} />
      </Glass>

      <Section title="Details">
        <Card>
          {credit != null ? <KeyValue label="Credit limit" value={fmt.money(a.creditLimit ?? 0)} /> : null}
          {credit != null ? <KeyValue label="Available credit" hint="Not counted as your money" value={fmt.money(credit)} /> : null}
          {prot && prot.total > 0 ? <KeyValue label="Set aside here" value={fmt.money(prot.total)} valueColor={colors.accent} /> : null}
          {holdings ? <KeyValue label="Recorded holdings" hint="Included in this balance, not added again" value={fmt.money(holdings)} /> : null}
          <KeyValue label="Balance recorded" value={`${fmt.money(a.openingBalance)} on ${fmt.date(a.openingDate, { year: true })}`} hint="Later transactions are added to this" />
          {a.institution ? <KeyValue label="Institution" value={a.institution} /> : null}
          {a.notes ? <Txt v="small" c={colors.text2} style={{ marginTop: space.sm }}>{a.notes}</Txt> : null}
        </Card>
      </Section>

      {goals.length ? (
        <Section title="Goals held here">
          <Card padded={false} style={{ paddingHorizontal: space.lg }}>
            {goals.map((g, i) => (
              <View key={g.id}>
                {i ? <Divider /> : null}
                <ListRow icon="target" title={g.name} value={fmt.money(g.allocated)} onPress={() => router.push({ pathname: '/goals/[id]', params: { id: g.id } })} />
              </View>
            ))}
          </Card>
        </Section>
      ) : null}

      <Section title="Recent activity">
        <Card padded={false} style={{ paddingHorizontal: space.lg }}>
          {txns.length ? (
            txns.map((t, i) => {
              const eff = transactionEffect(t, a.id);
              return (
                <View key={t.id}>
                  {i ? <Divider /> : null}
                  <ListRow title={t.description || TXN_LABELS[t.type]} subtitle={`${fmt.short(t.date)} · ${t.type === 'expense' || t.type === 'refund' ? categoryName(data, t.categoryId) : TXN_LABELS[t.type]}`} value={`${eff > 0 ? '+' : ''}${fmt.money(eff)}`} valueColor={eff > 0 ? colors.positive : colors.text} onPress={() => router.push({ pathname: '/transactions/[id]', params: { id: t.id } })} />
                </View>
              );
            })
          ) : (
            <Txt v="small" c={colors.text2} style={{ paddingVertical: space.lg }}>
              No transactions recorded for this account.
            </Txt>
          )}
        </Card>
      </Section>

      <Section>
        <View style={{ gap: space.sm }}>
          {a.archived ? <Button title="Restore account" variant="secondary" onPress={() => useApp.getState().upsert('accounts', { ...a, archived: false })} /> : null}
          <Button title={a.archived ? 'Delete account' : 'Delete or archive'} icon="trash-2" variant="destructive" onPress={del} />
        </View>
      </Section>
    </Screen>
  );
}
