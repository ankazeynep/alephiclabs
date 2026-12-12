import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../ui/Screen';
import { Button, Card, Divider, Glass, KeyValue, Section, Txt } from '../ui/core';
import { DonutChart, LineChart } from '../charts';
import { colors, gradients, space } from '../theme/tokens';
import { useData } from '../state/store';
import { memo, useBalances, useFormat, useNetWorth, useToday } from '../state/derived';
import { netWorthHistory } from '../domain/reports';
import { ACCOUNT_TYPE_LABELS } from '../domain/defaults';
import { ASSET_LABELS } from '../state/labels';

export default function NetWorth() {
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const nw = useNetWorth();
  const balances = useBalances();
  const hist = memo(data, `nwh:${today}`, () => netWorthHistory(data, today));
  const groups: { label: string; value: number }[] = [];
  const byType: Record<string, number> = {};
  for (const a of data.accounts) if (a.includeInNetWorth && !a.archived && a.type !== 'credit_card' && (balances[a.id] ?? 0) > 0) byType[ACCOUNT_TYPE_LABELS[a.type]] = (byType[ACCOUNT_TYPE_LABELS[a.type]] ?? 0) + (balances[a.id] ?? 0);
  for (const [k, v] of Object.entries(nw.byAssetType)) if (v > 0) byType[(ASSET_LABELS as any)[k] ?? k] = (byType[(ASSET_LABELS as any)[k] ?? k] ?? 0) + v;
  for (const [label, value] of Object.entries(byType)) groups.push({ label, value });
  groups.sort((a, b) => b.value - a.value);
  const first = hist[0];
  const change = first ? nw.netWorth - first.netWorth : 0;
  return (
    <Screen back eyebrow="Plan" title="Net worth">
      <Glass gradient={gradients.hero}>
        <Txt v="label" c={colors.text2}>
          Net worth today
        </Txt>
        <Txt v="hero" c={nw.netWorth < 0 ? colors.negative : colors.text} style={{ marginTop: 4 }}>
          {fmt.money(nw.netWorth)}
        </Txt>
        {hist.length > 1 ? (
          <Txt v="small" c={change >= 0 ? colors.positive : colors.negative}>
            {change >= 0 ? '+' : ''}
            {fmt.money(change)} since {fmt.month(first.date.slice(0, 7))}
          </Txt>
        ) : null}
        {hist.length > 1 && !fmt.hidden ? (
          <View style={{ marginTop: space.lg }}>
            <LineChart series={[{ key: 'nw', values: hist.map((h) => h.netWorth / 100), color: colors.accent2, fill: true }]} labels={hist.map((h) => fmt.month(h.date.slice(0, 7)))} height={140} shadeNegative={false} formatValue={(v) => fmt.money(Math.round(v * 100), { cents: false })} accessibilityLabel={`Net worth over ${hist.length} months, from ${fmt.money(first.netWorth)} to ${fmt.money(nw.netWorth)}.`} />
          </View>
        ) : null}
      </Glass>
      <Section title="Assets and liabilities">
        <Card>
          <KeyValue label="Total assets" value={fmt.money(nw.assets)} strong />
          <KeyValue label="Liquid" hint="Cash and bank accounts" value={fmt.money(nw.liquidAssets)} />
          <KeyValue label="Investments and other" value={fmt.money(nw.illiquidAssets)} />
          <Divider style={{ marginVertical: space.sm }} />
          <KeyValue label="Total liabilities" value={`−${fmt.money(nw.liabilities)}`} strong valueColor={colors.negative} />
          {nw.byLiability.map((l) => (
            <KeyValue key={l.id} label={l.name} value={`−${fmt.money(l.amount)}`} />
          ))}
        </Card>
      </Section>
      {groups.length ? (
        <Section title="What you own">
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
              <DonutChart size={130} segments={groups.map((g, i) => ({ value: g.value, color: colors.chart[i % colors.chart.length] }))} center={fmt.money(nw.assets, { compact: true })} sub="assets" accessibilityLabel={`Assets: ${groups.map((g) => `${g.label} ${fmt.money(g.value)}`).join(', ')}`} />
              <View style={{ flex: 1 }}>
                {groups.slice(0, 7).map((g, i) => (
                  <View key={g.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.chart[i % colors.chart.length] }} />
                    <Txt v="small" c={colors.text2} style={{ flex: 1 }} numberOfLines={1}>
                      {g.label}
                    </Txt>
                    <Txt v="num">{Math.round((g.value / Math.max(1, nw.assets)) * 100)}%</Txt>
                  </View>
                ))}
              </View>
            </View>
          </Card>
        </Section>
      ) : null}
      <Section title="Method">
        <Txt v="small" c={colors.text2}>
          Net worth is everything you own minus everything you owe. Accounts count at their balance; holdings inside an account are not added again; credit-card balances count once, through the card; credit limits are never counted. History comes from monthly snapshots taken automatically when you open the app.
        </Txt>
      </Section>
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.lg }}>
        <Button title="Assets" variant="secondary" style={{ flex: 1 }} onPress={() => router.push('/assets')} />
        <Button title="Debts" variant="secondary" style={{ flex: 1 }} onPress={() => router.push('/debts')} />
      </View>
    </Screen>
  );
}
