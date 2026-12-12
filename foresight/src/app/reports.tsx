import React, { useState } from 'react';
import { View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Card, Divider, EmptyState, KeyValue, Section, Segmented, Txt } from '../ui/core';
import { BarChart, DonutChart, Legend } from '../charts';
import { colors, space } from '../theme/tokens';
import { useData } from '../state/store';
import { memo, useFormat, useToday } from '../state/derived';
import { actualsSeries, averageSpending, hasHistory } from '../domain/reports';
import { categoryName } from '../state/factories';

export default function Reports() {
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const [months, setMonths] = useState<'3' | '6' | '12'>('6');
  const series = memo(data, `actuals:${today}:${months}`, () => actualsSeries(data, today, Number(months)));
  if (!hasHistory(series)) return <Screen back title="Reports"><EmptyState icon="bar-chart-2" title="No history yet" body="Reports use the transactions you record. Mark bills as paid and add spending to build them up." /></Screen>;
  const totals = series.reduce((acc, s) => ({ income: acc.income + s.income, spending: acc.spending + s.spending, debt: acc.debt + s.debtPayments, savings: acc.savings + s.savings + s.investments, essential: acc.essential + s.essential, discretionary: acc.discretionary + s.discretionary, subs: acc.subs + s.subscriptions }), { income: 0, spending: 0, debt: 0, savings: 0, essential: 0, discretionary: 0, subs: 0 });
  const byCat: Record<string, number> = {};
  for (const s of series) for (const [k, v] of Object.entries(s.byCategory)) byCat[k] = (byCat[k] ?? 0) + v;
  const cats = Object.entries(byCat).filter(([k]) => k !== 'debt').sort((a, b) => b[1] - a[1]);
  const savingsRate = totals.income > 0 ? (totals.income - totals.spending - totals.debt) / totals.income : null;
  return (
    <Screen back eyebrow="Insight" title="Reports" subtitle="From recorded transactions. The current month is partial.">
      <Segmented small options={[{ key: '3', label: '3 months' }, { key: '6', label: '6 months' }, { key: '12', label: '12 months' }]} value={months} onChange={setMonths} />
      <Section title="Cash flow">
        <Card>
          <BarChart groups={series.map((s) => ({ label: fmt.month(s.period).slice(0, 3), values: [{ value: s.income / 100, color: colors.positive }, { value: s.spending / 100, color: colors.accent }, { value: s.debtPayments / 100, color: colors.warning }] }))} accessibilityLabel={series.map((s) => `${fmt.month(s.period)}: income ${fmt.money(s.income)}, spending ${fmt.money(s.spending)}, debt ${fmt.money(s.debtPayments)}`).join('. ')} />
          <Legend items={[{ label: 'Income', color: colors.positive }, { label: 'Spending', color: colors.accent }, { label: 'Debt payments', color: colors.warning }]} />
          <Divider style={{ marginVertical: space.md }} />
          <KeyValue label="Income" value={fmt.money(totals.income)} valueColor={colors.positive} />
          <KeyValue label="Spending" value={fmt.money(totals.spending)} />
          <KeyValue label="Debt payments" value={fmt.money(totals.debt)} />
          <KeyValue label="Moved to savings and investments" value={fmt.money(totals.savings)} />
          <KeyValue label="Net cash flow" value={fmt.money(totals.income - totals.spending - totals.debt)} strong />
          {savingsRate != null ? <KeyValue label="Share of income kept" hint="(Income − spending − debt payments) ÷ income" value={`${Math.round(savingsRate * 100)}%`} /> : null}
          <KeyValue label="Average monthly spending" value={fmt.money(averageSpending(series))} />
        </Card>
      </Section>
      <Section title="Spending by category">
        <Card>
          <View style={{ alignItems: 'center', marginBottom: space.md }}>
            <DonutChart size={150} segments={cats.map(([, v], i) => ({ value: v, color: colors.chart[i % colors.chart.length] }))} center={fmt.money(totals.spending, { compact: true })} sub="spent" accessibilityLabel={cats.slice(0, 6).map(([k, v]) => `${categoryName(data, k)} ${fmt.money(v)}`).join(', ')} />
          </View>
          {cats.map(([k, v], i) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.chart[i % colors.chart.length] }} />
              <Txt v="small" style={{ flex: 1 }}>{categoryName(data, k)}</Txt>
              <Txt v="caption" c={colors.muted}>{Math.round((v / Math.max(1, totals.spending)) * 100)}%</Txt>
              <Txt v="num" style={{ width: 90, textAlign: 'right' }}>{fmt.money(v, { cents: false })}</Txt>
            </View>
          ))}
        </Card>
      </Section>
      <Section title="Essential vs discretionary">
        <Card>
          <KeyValue label="Essential" value={fmt.money(totals.essential)} />
          <KeyValue label="Discretionary" value={fmt.money(totals.discretionary)} />
          <KeyValue label="Subscriptions" value={fmt.money(totals.subs)} hint="Part of the totals above" />
        </Card>
      </Section>
      <Txt v="caption" c={colors.muted} style={{ marginTop: space.lg }}>
        Spending is expenses minus refunds. Transfers between your accounts, savings and credit-card repayments are not spending; card purchases count once, when made.
      </Txt>
    </Screen>
  );
}
