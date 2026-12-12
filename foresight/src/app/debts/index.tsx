import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Badge, Card, Divider, EmptyState, IconButton, KeyValue, ListRow, Section, Txt } from '../../ui/core';
import { colors, space } from '../../theme/tokens';
import { useData } from '../../state/store';
import { memo, useBalances, useFormat, useToday } from '../../state/derived';
import { debtBalance } from '../../domain/balances';
import { projectDebtFromToday } from '../../domain/debts';
import { addDays } from '../../domain/dates';
import { describeSchedule, monthlyEquivalent } from '../../domain/schedule';
import { roundMinor } from '../../domain/money';
import { DEBT_LABELS } from '../../state/labels';

export default function Debts() {
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const balances = useBalances();
  const rows = data.debts.map((d) => {
    const bal = debtBalance(d, data.accounts, balances);
    const proj = memo(data, `debt:${d.id}:${today}`, () => projectDebtFromToday(d, { accounts: data.accounts, balances, transactions: data.transactions, today, overdueSince: addDays(today, -30) }));
    return { d, bal, proj };
  });
  const total = rows.reduce((s, r) => s + r.bal, 0);
  const monthly = roundMinor(data.debts.reduce((s, d) => s + monthlyEquivalent(d.paymentAmount, d.schedule), 0));
  return (
    <Screen back title="Debts" right={<IconButton name="plus" label="Add debt" filled onPress={() => router.push('/debts/edit')} />}>
      {rows.length ? (
        <Card>
          <KeyValue label="Total owed" value={fmt.money(total)} strong valueColor={colors.negative} />
          <KeyValue label="Scheduled payments per month" value={fmt.money(monthly)} />
          <Txt v="caption" c={colors.muted} style={{ marginTop: space.sm }}>
            The amount owed is the outstanding balance, not the sum of future payments.
          </Txt>
        </Card>
      ) : (
        <EmptyState icon="credit-card" title="No debts recorded" body="Add loans, credit cards or buy-now-pay-later plans to include their payments in your forecast." action="Add debt" onAction={() => router.push('/debts/edit')} />
      )}
      {rows.length ? (
        <Section title="Balances">
          <Card padded={false} style={{ paddingHorizontal: space.lg }}>
            {rows.map(({ d, bal, proj }, i) => (
              <View key={d.id}>
                {i ? <Divider /> : null}
                <ListRow
                  icon="credit-card"
                  title={d.name}
                  subtitle={
                    <View style={{ marginTop: 3, gap: 4 }}>
                      <Txt v="caption" c={colors.muted}>
                        {DEBT_LABELS[d.type]} · {fmt.money(d.paymentAmount, { cents: false })} {describeSchedule(d.schedule).toLowerCase()}
                      </Txt>
                      <View style={{ flexDirection: 'row', gap: 4, flexWrap: 'wrap' }}>
                        {d.interestModel === 'amortizing' && d.apr != null ? <Badge tone="neutral" label={`${d.apr}% APR`} small icon={null} /> : d.interestModel === 'interest_free' ? <Badge tone="positive" label="Interest-free" small /> : <Badge tone="warning" label="Interest unknown" small />}
                        {proj.payoffDate && proj.paidOff ? <Badge tone="info" icon="flag" label={`Paid off ${fmt.date(proj.payoffDate, { year: true })}`} small /> : null}
                        {proj.negativeAmortization ? <Badge tone="negative" label="Payment below interest" small /> : null}
                      </View>
                    </View>
                  }
                  value={fmt.money(bal)}
                  valueColor={colors.text}
                  onPress={() => router.push({ pathname: '/debts/[id]', params: { id: d.id } })}
                />
              </View>
            ))}
          </Card>
        </Section>
      ) : null}
    </Screen>
  );
}
