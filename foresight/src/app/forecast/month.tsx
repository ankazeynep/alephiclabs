import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Badge, Card, Divider, KeyValue, ListRow, Note, Section, Txt } from '../../ui/core';
import { colors, space } from '../../theme/tokens';
import { useData } from '../../state/store';
import { useForecast, useFormat } from '../../state/derived';
import { categoryName } from '../../state/factories';

export default function MonthDetail() {
  const { period } = useLocalSearchParams<{ period: string }>();
  const data = useData();
  const fmt = useFormat();
  const f = useForecast({ months: 24 });
  const mo = f.months.find((x) => x.period === period);
  if (!mo) return <Screen back title="Month"><Note>This month is outside the forecast.</Note></Screen>;
  const events = f.events.filter((e) => e.date >= mo.start && e.date <= mo.end && e.date >= f.start);
  const income = events.filter((e) => e.liquidDelta > 0);
  const big = events.filter((e) => e.liquidDelta < 0 && e.kind !== 'everyday').sort((a, b) => a.liquidDelta - b.liquidDelta).slice(0, 12);
  const cats = Object.entries(mo.byCategory).sort((a, b) => b[1] - a[1]);
  const status = mo.status === 'gap' ? { tone: 'negative' as const, label: 'Funding gap' } : mo.status === 'protected' ? { tone: 'warning' as const, label: 'Uses money set aside' } : mo.status === 'reserve' ? { tone: 'warning' as const, label: 'Below reserve' } : { tone: 'positive' as const, label: 'On track' };
  return (
    <Screen back eyebrow="Forecast" title={fmt.month(mo.period, true)} subtitle={`${fmt.date(mo.start)} – ${fmt.date(mo.end)}`}>
      <Badge tone={status.tone} label={status.label} />
      <Card style={{ marginTop: space.lg }}>
        <KeyValue label="Opening balance" value={fmt.money(mo.opening)} />
        <KeyValue label="Income" value={`+${fmt.money(mo.income)}`} valueColor={colors.positive} />
        <KeyValue label="Spending and bills" value={`−${fmt.money(mo.expenses)}`} />
        <KeyValue label="Debt payments" value={`−${fmt.money(mo.debt)}`} />
        <KeyValue label="Savings" value={`−${fmt.money(mo.savings)}`} hint="Moved to goals; still yours" />
        {mo.oneTime ? <KeyValue label="Planned purchases" value={`−${fmt.money(mo.oneTime)}`} /> : null}
        <Divider style={{ marginVertical: space.sm }} />
        <KeyValue label="Net cash flow" value={`${mo.net >= 0 ? '+' : ''}${fmt.money(mo.net)}`} valueColor={mo.net < 0 ? colors.negative : colors.text} strong />
        <KeyValue label="Closing balance" value={fmt.money(mo.closing)} strong />
        <KeyValue label="Lowest point" value={`${fmt.money(mo.low)} · ${fmt.short(mo.lowDate)}`} valueColor={mo.low < 0 ? colors.negative : colors.text} />
        {mo.fundingGap ? <KeyValue label="Largest shortfall" value={fmt.money(mo.fundingGap)} valueColor={colors.negative} /> : null}
      </Card>
      {mo.net >= 0 && mo.low < mo.opening * 0.25 ? <Note tone="warning" style={{ marginTop: space.md }}>The month ends positive, but cash runs low around {fmt.short(mo.lowDate)} before income arrives.</Note> : null}

      <Section title="Money in">
        <Card padded={false} style={{ paddingHorizontal: space.lg }}>
          {income.length ? income.map((e, i) => (
            <View key={e.id}>
              {i ? <Divider /> : null}
              <ListRow dense title={e.label} subtitle={`${fmt.short(e.date)}${e.certainty && e.certainty !== 'confirmed' ? ` · ${e.certainty}` : ''}`} value={`+${fmt.money(e.liquidDelta)}`} valueColor={colors.positive} />
            </View>
          )) : <Txt v="small" c={colors.text2} style={{ paddingVertical: space.md }}>No income expected.</Txt>}
        </Card>
      </Section>
      <Section title="Largest payments">
        <Card padded={false} style={{ paddingHorizontal: space.lg }}>
          {big.map((e, i) => (
            <View key={e.id}>
              {i ? <Divider /> : null}
              <ListRow dense title={e.label} subtitle={`${fmt.short(e.date)}${e.overdue ? ' · overdue' : ''}${e.estimate ? ' · estimate' : ''}`} value={fmt.money(-e.liquidDelta)} />
            </View>
          ))}
        </Card>
      </Section>
      {cats.length ? (
        <Section title="By category">
          <Card>
            {cats.map(([id, v]) => (
              <KeyValue key={id} label={categoryName(data, id)} value={fmt.money(v)} />
            ))}
            <Txt v="caption" c={colors.muted} style={{ marginTop: space.sm }}>Essential {fmt.money(mo.essential)} · Discretionary {fmt.money(mo.discretionary)}</Txt>
          </Card>
        </Section>
      ) : null}
    </Screen>
  );
}
