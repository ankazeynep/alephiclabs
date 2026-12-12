import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Badge, Card, Divider, EmptyState, IconButton, Note, ProgressBar, Section, Txt } from '../../ui/core';
import { colors, space } from '../../theme/tokens';
import { useData } from '../../state/store';
import { memo, useFormat, useToday } from '../../state/derived';
import { budgetReport, BudgetLine } from '../../domain/planning';
import { addMonthKey, periodOf } from '../../domain/dates';

const STATUS = {
  ok: { tone: 'positive' as const, label: 'On track' },
  approaching: { tone: 'warning' as const, label: 'Close to limit' },
  projected_over: { tone: 'warning' as const, label: 'On pace to exceed' },
  over: { tone: 'negative' as const, label: 'Over budget' },
};

export default function Budgets() {
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const current = periodOf(today, data.prefs.monthStartDay);
  const [period, setPeriod] = useState(current);
  const r = memo(data, `budget:${period}:${today}`, () => budgetReport(data, period, today));

  const lineView = (l: BudgetLine, strong?: boolean) => {
    const st = STATUS[l.status];
    const color = l.status === 'over' ? colors.negative : l.status === 'ok' ? colors.accent2 : colors.warning;
    return (
      <View key={l.key} style={{ paddingVertical: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
          <Txt v={strong ? 'section' : 'bodyMedium'} style={{ flex: 1 }} numberOfLines={1}>
            {l.label}
          </Txt>
          <Txt v="num" c={colors.text2}>
            {fmt.money(l.spent, { cents: false })} / {fmt.money(l.budget, { cents: false })}
          </Txt>
        </View>
        <ProgressBar value={l.ratio} color={color} marker={period === current ? r.elapsedShare : undefined} label={`${l.label}: ${Math.round(l.ratio * 100)}% used`} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
          <Badge tone={st.tone} label={st.label} small />
          <Txt v="caption" c={colors.muted}>
            {l.remaining >= 0 ? `${fmt.money(l.remaining, { cents: false })} left` : `${fmt.money(-l.remaining, { cents: false })} over`}
            {l.upcoming ? ` · ${fmt.money(l.upcoming, { cents: false })} scheduled` : ''}
            {l.projected != null ? ` · projected ${fmt.money(l.projected, { cents: false })}` : ''}
          </Txt>
        </View>
      </View>
    );
  };

  return (
    <Screen back title="Budgets" right={<IconButton name={r.plan ? 'edit-2' : 'plus'} label={r.plan ? 'Edit budget' : 'Create budget'} filled onPress={() => router.push({ pathname: '/budgets/edit', params: { period } })} />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton name="chevron-left" label="Previous month" onPress={() => setPeriod(addMonthKey(period, -1))} />
        <View style={{ alignItems: 'center' }}>
          <Txt v="heading">{fmt.month(period, true)}</Txt>
          <Txt v="caption" c={colors.text2}>
            {fmt.date(r.start)} – {fmt.date(r.end)}
          </Txt>
        </View>
        <IconButton name="chevron-right" label="Next month" onPress={() => setPeriod(addMonthKey(period, 1))} color={period >= addMonthKey(current, 2) ? colors.muted : colors.text} />
      </View>
      {r.inherited && r.plan ? <Note style={{ marginTop: space.md }}>Using the budget set for {fmt.month(r.plan.period, true)}. Edit to set limits just for this month onward.</Note> : null}
      {!r.plan ? (
        <EmptyState icon="pie-chart" title="No budget for this month" body="Set an overall limit, essential and discretionary limits, or limits per category." action="Create budget" onAction={() => router.push({ pathname: '/budgets/edit', params: { period } })} />
      ) : (
        <>
          {r.overall || r.essential || r.discretionary ? (
            <Section title="Totals">
              <Card style={{ paddingVertical: space.xs }}>
                {[r.overall, r.essential, r.discretionary].filter(Boolean).map((l, i) => (
                  <View key={l!.key}>
                    {i ? <Divider /> : null}
                    {lineView(l!, l!.key === 'overall')}
                  </View>
                ))}
              </Card>
            </Section>
          ) : null}
          {r.categories.length ? (
            <Section title="Categories">
              <Card style={{ paddingVertical: space.xs }}>
                {r.categories.map((l, i) => (
                  <View key={l.key}>
                    {i ? <Divider /> : null}
                    {lineView(l)}
                  </View>
                ))}
              </Card>
            </Section>
          ) : null}
          {r.unbudgetedSpent > 0 ? (
            <Txt v="small" c={colors.text2} style={{ marginTop: space.md }}>
              {fmt.money(r.unbudgetedSpent)} spent in categories without a limit.
            </Txt>
          ) : null}
          <Txt v="caption" c={colors.muted} style={{ marginTop: space.lg }}>
            Spent counts recorded expenses minus refunds. Transfers, savings and card repayments are not spending. Projections add scheduled bills and extend the pace of other spending to the end of the month.
          </Txt>
        </>
      )}
    </Screen>
  );
}
