import React from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Badge, Button, Card, Glass, IconButton, KeyValue, Note, Section, Txt } from '../../ui/core';
import { colors, gradients, space } from '../../theme/tokens';
import { useApp, useData } from '../../state/store';
import { useFormat } from '../../state/derived';
import { accountName, categoryName } from '../../state/factories';
import { TXN_LABELS, txnSign } from '../../state/labels';
import { confirm } from '../../lib/confirm';

export default function TransactionDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData();
  const fmt = useFormat();
  const t = data.transactions.find((x) => x.id === id);
  if (!t) return <Screen back title="Transaction"><Note>This transaction no longer exists.</Note></Screen>;
  const s = txnSign(t);
  const source = t.link ? (t.link.kind === 'obligation' ? data.obligations.find((o) => o.id === t.link!.sourceId)?.name : t.link.kind === 'income' ? data.incomes.find((o) => o.id === t.link!.sourceId)?.name : t.link.kind === 'debt' ? data.debts.find((o) => o.id === t.link!.sourceId)?.name : t.link.kind === 'goal' ? data.goals.find((o) => o.id === t.link!.sourceId)?.name : data.simulations.find((o) => o.id === t.link!.sourceId)?.name) : null;

  const del = async () => {
    const ok = await confirm('Delete transaction?', t.link ? 'The scheduled item it settled will show as due again in your forecast.' : 'Your account balance will change accordingly.', 'Delete', true);
    if (!ok) return;
    useApp.getState().remove('transactions', t.id);
    router.back();
  };

  return (
    <Screen back eyebrow={TXN_LABELS[t.type]} title={t.description || TXN_LABELS[t.type]} right={<IconButton name="edit-2" label="Edit" onPress={() => router.push({ pathname: '/transactions/edit', params: { id: t.id } })} />}>
      <Glass gradient={gradients.hero}>
        <Txt v="hero" c={s > 0 ? colors.positive : colors.text}>
          {s > 0 ? '+' : s < 0 ? '−' : ''}
          {fmt.money(Math.abs(t.amount))}
        </Txt>
        <Txt v="small" c={colors.text2} style={{ marginTop: 4 }}>
          {fmt.date(t.date, { weekday: true, year: true })}
        </Txt>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: space.md, flexWrap: 'wrap' }}>
          <Badge tone={t.status === 'scheduled' ? 'info' : 'positive'} icon={t.status === 'scheduled' ? 'clock' : 'check'} label={t.status === 'scheduled' ? 'Scheduled' : 'Completed'} small />
          {t.link ? <Badge tone="accent" icon="link" label="Matched to plan" small /> : null}
        </View>
      </Glass>
      <Section title="Details">
        <Card>
          <KeyValue label={t.toAccountId ? 'From' : 'Account'} value={accountName(data, t.accountId)} />
          {t.toAccountId ? <KeyValue label="To" value={accountName(data, t.toAccountId)} /> : null}
          {t.categoryId ? <KeyValue label="Category" value={categoryName(data, t.categoryId)} /> : null}
          {source ? <KeyValue label="Settles" value={source} hint={t.link ? `Scheduled for ${fmt.date(t.link.occurrenceDate)}` : undefined} /> : null}
          {t.tags.length ? <KeyValue label="Tags" value={t.tags.join(', ')} /> : null}
          {t.notes ? <Txt v="small" c={colors.text2} style={{ marginTop: space.sm }}>{t.notes}</Txt> : null}
        </Card>
      </Section>
      <Section>
        <View style={{ gap: space.sm }}>
          {t.status === 'scheduled' ? <Button title="Mark as completed today" icon="check" variant="secondary" onPress={() => useApp.getState().upsert('transactions', { ...t, status: 'completed', date: useApp.getState().today })} /> : null}
          {t.link && t.link.kind !== 'simulation' ? <Button title="Unmatch from plan" variant="secondary" onPress={() => useApp.getState().upsert('transactions', { ...t, link: null })} /> : null}
          <Button title="Delete" icon="trash-2" variant="destructive" onPress={del} />
        </View>
      </Section>
    </Screen>
  );
}
