import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Badge, Card, EmptyState, IconButton, Note, ProgressBar, Section, Txt } from '../../ui/core';
import { colors, space } from '../../theme/tokens';
import { useData } from '../../state/store';
import { useBalances, useFormat, useToday } from '../../state/derived';
import { goalProgress, GoalProgress } from '../../domain/planning';
import { overAllocations } from '../../domain/balances';

const GOAL_STATUS: Record<GoalProgress['status'], { tone: 'positive' | 'warning' | 'neutral' | 'info'; label: string }> = {
  complete: { tone: 'positive', label: 'Complete' },
  on_track: { tone: 'positive', label: 'On track' },
  behind: { tone: 'warning', label: 'Behind' },
  no_plan: { tone: 'neutral', label: 'No contributions' },
  no_deadline: { tone: 'info', label: 'No target date' },
};

export default function Goals() {
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const balances = useBalances();
  const goals = data.goals.filter((g) => !g.archived).map((g) => goalProgress(g, today));
  const over = overAllocations(data.goals, data.accounts, balances);
  const order = { high: 0, medium: 1, low: 2 };
  goals.sort((a, b) => Number(b.goal.isEmergencyFund) - Number(a.goal.isEmergencyFund) || order[a.goal.priority] - order[b.goal.priority]);
  return (
    <Screen back title="Goals" right={<IconButton name="plus" label="New goal" filled onPress={() => router.push('/goals/edit')} />}>
      {over.map((o) => (
        <Note key={o.accountId} tone="warning" style={{ marginBottom: space.sm }}>
          Goals assigned to {data.accounts.find((a) => a.id === o.accountId)?.name ?? 'an account'} total {fmt.money(o.allocated)}, more than its {fmt.money(o.balance)} balance. Only the balance is treated as set aside.
        </Note>
      ))}
      {goals.length ? (
        goals.map((g) => {
          const st = GOAL_STATUS[g.status];
          return (
            <Card key={g.goal.id} style={{ marginBottom: space.md }} onPress={() => router.push({ pathname: '/goals/[id]', params: { id: g.goal.id } })} accessibilityLabel={`${g.goal.name}, ${Math.round(g.progress * 100)}% of ${fmt.money(g.goal.target)}, ${st.label}`}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: space.sm }}>
                <Txt v="section" style={{ flex: 1 }} numberOfLines={1}>
                  {g.goal.name}
                </Txt>
                <Badge tone={st.tone} label={st.label} small />
              </View>
              <ProgressBar value={g.progress} color={g.status === 'behind' ? colors.warning : colors.accent2} height={8} label={`${Math.round(g.progress * 100)}%`} />
              <View style={{ flexDirection: 'row', marginTop: space.sm }}>
                <Txt v="num" style={{ flex: 1 }}>
                  {fmt.money(g.goal.allocated, { cents: false })} <Txt v="small" c={colors.text2}>of {fmt.money(g.goal.target, { cents: false })}</Txt>
                </Txt>
                <Txt v="caption" c={colors.text2}>
                  {g.goal.targetDate ? `by ${fmt.date(g.goal.targetDate, { year: true })}` : g.projectedCompletion ? `around ${fmt.month(g.projectedCompletion.slice(0, 7))}` : ''}
                </Txt>
              </View>
              {g.goal.isEmergencyFund ? <Txt v="caption" c={colors.accent} style={{ marginTop: 4 }}>Emergency fund</Txt> : null}
            </Card>
          );
        })
      ) : (
        <EmptyState icon="target" title="No goals yet" body="Set money aside for a trip, a deposit or an emergency fund. Money allocated to goals is protected in forecasts and simulations." action="Create goal" onAction={() => router.push('/goals/edit')} />
      )}
      <Section title="How goals work">
        <Txt v="small" c={colors.text2}>
          Money allocated to a goal stays in its account but is treated as set aside. The forecast and simulator warn before any plan would need it.
        </Txt>
      </Section>
    </Screen>
  );
}
