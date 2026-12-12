import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Card, Divider, ListRow, ProgressBar, Section, Txt } from '../../ui/core';
import { HealthBadge, SummaryTile, WorkspaceBadge } from '../../ui/finance';
import { colors, space } from '../../theme/tokens';
import { useData } from '../../state/store';
import { memo, useFormat, useHealth, useNetWorth, useToday } from '../../state/derived';
import { budgetReport, emergencyFund, goalProgress } from '../../domain/planning';
import { periodOf } from '../../domain/dates';

export default function Plan() {
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const nw = useNetWorth();
  const health = useHealth();
  const period = periodOf(today, data.prefs.monthStartDay);
  const budget = memo(data, `budget:${period}:${today}`, () => budgetReport(data, period, today));
  const ef = memo(data, 'ef', () => emergencyFund(data));
  const goals = data.goals.filter((g) => !g.archived && !g.isEmergencyFund).map((g) => goalProgress(g, today));
  const behind = goals.filter((g) => g.status === 'behind').length;
  const overall = budget.overall;
  const worst = [...budget.categories].sort((a, b) => b.ratio - a.ratio)[0];

  return (
    <Screen tab title="Plan" right={<WorkspaceBadge />}>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <SummaryTile label="Net worth" icon="pie-chart" value={fmt.money(nw.netWorth, { compact: true })} sub="Assets minus debts" onPress={() => router.push('/networth')} />
        <SummaryTile label="Emergency fund" icon="umbrella" value={ef.coverageMonths == null ? '—' : `${ef.coverageMonths.toFixed(1)} mo`} sub={ef.target ? `${Math.round(Math.min(1, ef.current / ef.target) * 100)}% of target` : 'No target set'} onPress={() => router.push('/emergency')} />
      </View>

      <Section title="Budget" action="Budgets" onAction={() => router.push('/budgets')}>
        <Card onPress={() => router.push('/budgets')} accessibilityLabel="Open budgets">
          {overall ? (
            <>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                <Txt v="bodyMedium">{fmt.month(period, true)}</Txt>
                <Txt v="num" c={colors.text2}>
                  {fmt.money(overall.spent, { cents: false })} of {fmt.money(overall.budget, { cents: false })}
                </Txt>
              </View>
              <ProgressBar value={overall.ratio} marker={budget.elapsedShare} color={overall.status === 'over' ? colors.negative : overall.status === 'ok' ? colors.accent2 : colors.warning} label="Overall budget used" />
              <Txt v="caption" c={colors.muted} style={{ marginTop: 6 }}>
                The white mark shows how much of the month has passed.
                {worst && worst.status !== 'ok' ? ` ${worst.label}: ${worst.status === 'over' ? 'over budget' : worst.status === 'projected_over' ? 'on pace to go over' : 'close to the limit'}.` : ''}
              </Txt>
            </>
          ) : (
            <Txt v="small" c={colors.text2}>
              No budget yet. Set monthly limits to track spending against your plan.
            </Txt>
          )}
        </Card>
      </Section>

      <Section title="Goals" action="All goals" onAction={() => router.push('/goals')}>
        <Card padded={false} style={{ paddingHorizontal: space.lg }}>
          {goals.length ? (
            goals.slice(0, 4).map((g, i) => (
              <View key={g.goal.id}>
                {i ? <Divider /> : null}
                <ListRow
                  icon={(g.goal.icon as any) ?? 'target'}
                  title={g.goal.name}
                  subtitle={g.status === 'behind' ? 'Behind schedule' : g.status === 'complete' ? 'Complete' : g.status === 'on_track' ? 'On track' : g.status === 'no_plan' ? 'No contribution plan' : 'No target date'}
                  value={`${Math.round(g.progress * 100)}%`}
                  valueColor={g.status === 'behind' ? colors.warning : colors.text}
                  onPress={() => router.push({ pathname: '/goals/[id]', params: { id: g.goal.id } })}
                />
              </View>
            ))
          ) : (
            <ListRow icon="plus" title="Create a savings goal" onPress={() => router.push('/goals/edit')} />
          )}
        </Card>
        {behind ? (
          <Txt v="caption" c={colors.warning} style={{ marginTop: 6 }}>
            {behind} goal{behind > 1 ? 's are' : ' is'} behind schedule.
          </Txt>
        ) : null}
      </Section>

      <Section title="Money you owe and own">
        <Card padded={false} style={{ paddingHorizontal: space.lg }}>
          <ListRow icon="credit-card" title="Debts" subtitle={`${data.debts.length} tracked`} value={fmt.money(nw.liabilities, { cents: false })} onPress={() => router.push('/debts')} />
          <Divider />
          <ListRow icon="briefcase" title="Accounts" subtitle={`${data.accounts.filter((a) => !a.archived).length} accounts`} onPress={() => router.push('/accounts')} />
          <Divider />
          <ListRow icon="home" title="Assets" subtitle="Investments, property, vehicles" value={fmt.money(nw.trackedAssets, { cents: false })} onPress={() => router.push('/assets')} />
        </Card>
      </Section>

      <Section title="Insight">
        <Card padded={false} style={{ paddingHorizontal: space.lg }}>
          <ListRow icon="heart" title="Financial health" subtitle={<View style={{ flexDirection: 'row', gap: 4, marginTop: 4, flexWrap: 'wrap' }}>{(['strong', 'stable', 'attention', 'at_risk'] as const).filter((k) => health.counts[k]).map((k) => <HealthBadge key={k} status={k} small />)}</View>} onPress={() => router.push('/health')} />
          <Divider />
          <ListRow icon="bar-chart-2" title="Reports" subtitle="Spending, income and cash flow over time" onPress={() => router.push('/reports')} />
          <Divider />
          <ListRow icon="git-commit" title="Actual vs forecast" subtitle="How past forecasts compared with what happened" onPress={() => router.push('/actual-vs-forecast')} />
          <Divider />
          <ListRow icon="sliders" title="Scenario Lab" subtitle="What if your income or costs change?" onPress={() => router.push('/scenarios')} />
          <Divider />
          <ListRow icon="bell" title="Alerts" onPress={() => router.push('/alerts')} />
        </Card>
      </Section>

      <Section title="Setup">
        <Card padded={false} style={{ paddingHorizontal: space.lg }}>
          <ListRow icon="arrow-down-left" title="Income" subtitle={`${data.incomes.filter((i) => i.active).length} active sources`} onPress={() => router.push('/income')} />
          <Divider />
          <ListRow icon="file-text" title="Bills and subscriptions" subtitle={`${data.obligations.filter((o) => o.active).length} active`} onPress={() => router.push('/recurring')} />
          <Divider />
          <ListRow icon="settings" title="Settings" subtitle="Reserve, forecast assumptions, data and privacy" onPress={() => router.push('/settings')} />
        </Card>
      </Section>
    </Screen>
  );
}
