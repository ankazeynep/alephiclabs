import React, { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Badge, Button, Card, Divider, Glass, IconButton, KeyValue, Note, ProgressBar, Section, Txt } from '../../ui/core';
import { MoneyField } from '../../ui/fields';
import { MarkPaidSheet } from '../../ui/finance';
import { LineChart } from '../../charts';
import { colors, gradients, space } from '../../theme/tokens';
import { useData } from '../../state/store';
import { useBalances, useFormat, useToday, useUpcoming } from '../../state/derived';
import { debtBalance } from '../../domain/balances';
import { compareExtraPayment, projectDebtFromToday } from '../../domain/debts';
import { addDays } from '../../domain/dates';
import { describeSchedule } from '../../domain/schedule';
import { DEBT_LABELS } from '../../state/labels';
import type { UpcomingItem } from '../../domain/planning';

export default function DebtDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const balances = useBalances();
  const upcoming = useUpcoming(45);
  const [extra, setExtra] = useState<number | null>(null);
  const [paying, setPaying] = useState<UpcomingItem | null>(null);
  const d = data.debts.find((x) => x.id === id);
  if (!d) return <Screen back title="Debt"><Note>This debt no longer exists.</Note></Screen>;
  const bal = debtBalance(d, data.accounts, balances);
  const ctx = { accounts: data.accounts, balances, transactions: data.transactions, today, overdueSince: addDays(today, -30) };
  const proj = projectDebtFromToday(d, ctx);
  const cmp = extra ? compareExtraPayment(d, bal, today, { paymentOverride: d.paymentAmount + extra }) : null;
  const next = upcoming.find((u) => u.sourceType === 'debt' && u.sourceId === d.id);
  const paidShare = d.originalAmount ? 1 - bal / d.originalAmount : null;
  const points = proj.payments.filter((p) => p.balanceAfter != null);
  return (
    <Screen back eyebrow={DEBT_LABELS[d.type]} title={d.name} right={<IconButton name="edit-2" label="Edit debt" onPress={() => router.push({ pathname: '/debts/edit', params: { id: d.id } })} />}>
      <Glass gradient={gradients.hero}>
        <Txt v="label" c={colors.text2}>
          Outstanding balance
        </Txt>
        <Txt v="hero" style={{ marginTop: 4 }}>
          {fmt.money(bal)}
        </Txt>
        {paidShare != null ? (
          <View style={{ marginTop: space.md }}>
            <ProgressBar value={paidShare} color={colors.accent2} label="Share repaid" />
            <Txt v="caption" c={colors.text2} style={{ marginTop: 4 }}>
              {Math.round(paidShare * 100)}% of {fmt.money(d.originalAmount!, { cents: false })} repaid
            </Txt>
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 6, marginTop: space.md, flexWrap: 'wrap' }}>
          {d.interestModel === 'amortizing' && d.apr != null ? <Badge tone="neutral" label={`${d.apr}% APR`} icon="percent" small /> : d.interestModel === 'interest_free' ? <Badge tone="positive" label="Interest-free" small /> : <Badge tone="warning" label="Interest terms unknown" small />}
          {d.linkedAccountId ? <Badge tone="info" icon="link" label="Balance from card account" small /> : null}
        </View>
      </Glass>
      {next ? (
        <Card style={{ marginTop: space.lg }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Txt v="caption" c={next.overdue ? colors.negative : colors.text2}>
                {next.overdue ? 'Overdue payment' : 'Next payment'}
              </Txt>
              <Txt v="amountM">{fmt.money(next.amount)}</Txt>
              <Txt v="caption" c={colors.muted}>
                {fmt.date(next.occurrence, { weekday: true })}
              </Txt>
            </View>
            <Button title="Mark as paid" small icon="check" onPress={() => setPaying(next)} />
          </View>
        </Card>
      ) : null}
      {proj.negativeAmortization ? <Note tone="negative" style={{ marginTop: space.lg }}>The payment is smaller than the interest charged each period, so the balance would grow. Increase the payment to make progress.</Note> : null}
      {proj.notes.map((n) => (
        <Note key={n} style={{ marginTop: space.sm }}>
          {n}
        </Note>
      ))}

      <Section title="Payoff">
        <Card>
          <KeyValue label="Payment" value={`${fmt.money(d.paymentAmount)} · ${describeSchedule(d.schedule)}`} />
          <KeyValue label="Projected payoff" value={proj.payoffDate ? fmt.date(proj.payoffDate, { year: true }) : 'Not within 50 years'} hint={proj.paidOff ? undefined : 'Schedule ends before the balance is cleared'} />
          <KeyValue label="Remaining payments" value={String(proj.payments.length)} />
          <KeyValue label="Sum of remaining payments" value={fmt.money(proj.remainingTotal)} />
          <KeyValue label="Interest still to pay" value={proj.totalInterest == null ? 'Unknown' : fmt.money(proj.totalInterest)} hint={proj.interestKnown ? undefined : 'Add the APR to calculate interest. None is invented.'} valueColor={proj.totalInterest ? colors.warning : colors.text} />
          {points.length > 2 && !fmt.hidden ? (
            <View style={{ marginTop: space.md }}>
              <LineChart series={[{ key: 'b', values: [bal / 100, ...points.map((p) => (p.balanceAfter ?? 0) / 100)], color: colors.accent2, fill: true }]} labels={[fmt.short(today), ...points.map((p) => fmt.month(p.date.slice(0, 7)))]} height={130} shadeNegative={false} formatValue={(v) => fmt.money(Math.round(v * 100))} accessibilityLabel={`Balance falls from ${fmt.money(bal)} to zero by ${proj.payoffDate ? fmt.date(proj.payoffDate) : 'the end of the schedule'}.`} />
            </View>
          ) : null}
        </Card>
      </Section>

      <Section title="Pay extra each time?">
        <Card>
          <MoneyField label="Extra per payment" value={extra} onChange={setExtra} />
          {cmp ? (
            <>
              <KeyValue label="New payoff" value={cmp.withExtra.payoffDate ? fmt.date(cmp.withExtra.payoffDate, { year: true }) : '—'} />
              <KeyValue label="Months sooner" value={cmp.monthsSooner != null ? String(cmp.monthsSooner) : '—'} valueColor={colors.positive} />
              <KeyValue label="Interest saved" value={cmp.interestSaved == null ? 'Unknown (no APR)' : fmt.money(cmp.interestSaved)} valueColor={colors.positive} />
              <Txt v="caption" c={colors.muted} style={{ marginTop: space.sm }}>
                Test the effect on your cash flow in Scenario Lab before changing your payment.
              </Txt>
            </>
          ) : null}
        </Card>
      </Section>

      <Section title="Schedule">
        <Card padded={false} style={{ paddingHorizontal: space.lg }}>
          {proj.payments.slice(0, 24).map((p, i) => (
            <View key={p.date + i}>
              {i ? <Divider /> : null}
              <View style={{ flexDirection: 'row', paddingVertical: 10, alignItems: 'center' }}>
                <Txt v="small" c={p.overdue ? colors.negative : colors.text2} style={{ flex: 1.2 }}>
                  {fmt.date(p.date, { year: true })}
                  {p.overdue ? ' · overdue' : ''}
                </Txt>
                <Txt v="num" style={{ flex: 1, textAlign: 'right' }}>
                  {fmt.money(p.amount)}
                </Txt>
                <Txt v="num" c={colors.muted} style={{ flex: 1, textAlign: 'right' }}>
                  {p.interest == null ? '—' : fmt.money(p.interest)}
                </Txt>
                <Txt v="num" c={colors.text2} style={{ flex: 1.1, textAlign: 'right' }}>
                  {p.balanceAfter == null ? '—' : fmt.money(p.balanceAfter, { cents: false })}
                </Txt>
              </View>
            </View>
          ))}
        </Card>
        <Txt v="caption" c={colors.muted} style={{ marginTop: 6 }}>
          Columns: date, payment, interest, balance after.{proj.payments.length > 24 ? ` Showing 24 of ${proj.payments.length}.` : ''}
        </Txt>
      </Section>
      <MarkPaidSheet item={paying} onClose={() => setPaying(null)} />
    </Screen>
  );
}
