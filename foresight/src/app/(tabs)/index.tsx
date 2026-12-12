import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Badge, Button, Card, Divider, EmptyState, Glass, IconButton, ProgressBar, Section, Txt } from '../../ui/core';
import { AlertCard, HealthBadge, MarkPaidSheet, QuickAction, SummaryTile, UpcomingRow, WorkspaceBadge } from '../../ui/finance';
import { LineChart, StackedBar } from '../../charts';
import { colors, gradients, space } from '../../theme/tokens';
import { useApp, useData } from '../../state/store';
import { memo, useAlerts, useForecast, useFormat, useHealth, useNetWorth, usePosition, useToday, useUpcoming } from '../../state/derived';
import { goalProgress, nextPayday, periodActuals, UpcomingItem } from '../../domain/planning';
import { periodOf, relativeDays } from '../../domain/dates';
import { BRAND } from '../../config/brand';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function Home() {
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const pos = usePosition();
  const nw = useNetWorth();
  const f30 = useForecast({ months: 1 });
  const alerts = useAlerts();
  const health = useHealth();
  const upcoming = useUpcoming(14);
  const [paying, setPaying] = useState<UpcomingItem | null>(null);
  const hide = data.prefs.hideBalances;

  const payday = memo(data, `payday:${today}`, () => nextPayday(data, today));
  const month = memo(data, `actuals:${periodOf(today, data.prefs.monthStartDay)}`, () => periodActuals(data, periodOf(today, data.prefs.monthStartDay)));
  const goals = data.goals.filter((g) => !g.archived).map((g) => goalProgress(g, today)).sort((a, b) => (a.goal.priority === 'high' ? -1 : 0) - (b.goal.priority === 'high' ? -1 : 0)).slice(0, 2);


  if (!data.accounts.length) {
    return (
      <Screen tab eyebrow={fmt.date(today, { weekday: true })} title={BRAND.name} right={<IconButton name="settings" label="Settings" onPress={() => router.push('/settings')} color={colors.text2} />}>
        <EmptyState icon="briefcase" title="Add your first account" body="Your forecast starts from today’s balances. Add a checking or savings account to begin." action="Add account" onAction={() => router.push('/accounts/edit')} />
        <Button title="Run guided setup" variant="ghost" onPress={() => router.push('/onboarding/setup')} />
      </Screen>
    );
  }

  const m = f30.metrics;
  const series = f30.days.map((d) => d.low / 100);
  const labels = f30.days.map((d) => fmt.short(d.date));
  const lowIdx = f30.days.findIndex((d) => d.date === m.liquid.minDate);
  const status = m.liquid.firstBreach ? { tone: 'negative' as const, text: `Funding gap from ${fmt.short(m.liquid.firstBreach)}` } : m.unallocated.firstBreach ? { tone: 'warning' as const, text: `Dips into savings from ${fmt.short(m.unallocated.firstBreach)}` } : m.available.firstBreach ? { tone: 'warning' as const, text: `Below your reserve from ${fmt.short(m.available.firstBreach)}` } : { tone: 'positive' as const, text: 'Reserve holds for 30 days' };

  return (
    <Screen
      tab
      eyebrow={`${greeting()} · ${fmt.date(today, { weekday: true })}`}
      title="Overview"
      right={
        <>
          <WorkspaceBadge />
          <IconButton name={hide ? 'eye-off' : 'eye'} label={hide ? 'Show balances' : 'Hide balances'} onPress={() => useApp.getState().setPrefs({ hideBalances: !hide })} color={colors.text2} />
          <IconButton name="bell" label={`Alerts, ${alerts.length}`} onPress={() => router.push('/alerts')} color={colors.text2} />
          <IconButton name="settings" label="Settings" onPress={() => router.push('/settings')} color={colors.text2} />
        </>
      }
    >
      {/* Hero: what can be spent today */}
      <Glass gradient={gradients.hero} onPress={() => router.push('/accounts')} accessibilityLabel={`Available to spend ${fmt.money(pos.available)}`}>
        <Txt v="label" c={colors.text2}>
          Available to spend
        </Txt>
        <Txt v="display" c={pos.available < 0 ? colors.negative : colors.text} style={{ marginTop: 6 }} numberOfLines={1} adjustsFontSizeToFit>
          {fmt.money(pos.available)}
        </Txt>
        <Txt v="small" c={colors.text2} style={{ marginTop: 2 }}>
          Liquid cash after money set aside for goals and your {fmt.money(pos.reserve)} reserve.
        </Txt>
        <View style={{ marginTop: space.lg }}>
          <StackedBar
            accessibilityLabel={`Liquid cash ${fmt.money(pos.liquid)}: protected ${fmt.money(pos.protected)}, reserve ${fmt.money(Math.min(pos.reserve, Math.max(0, pos.unallocated)))}, available ${fmt.money(Math.max(0, pos.available))}`}
            parts={[
              { value: pos.protected, color: colors.accent },
              { value: Math.min(pos.reserve, Math.max(0, pos.unallocated)), color: colors.warning },
              { value: Math.max(0, pos.available), color: colors.accent2 },
            ]}
          />
          <View style={{ flexDirection: 'row', marginTop: space.md, gap: space.md }}>
            <Legendish color={colors.text} label="Liquid" value={fmt.money(pos.liquid)} />
            <Legendish color={colors.accent} label="Set aside" value={fmt.money(pos.protected)} />
            <Legendish color={colors.warning} label="Reserve" value={fmt.money(pos.reserve)} />
          </View>
        </View>
      </Glass>

      {/* Quick actions */}
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.lg }}>
        <QuickAction icon="plus" label="Add" onPress={() => router.push('/quick-add')} />
        <QuickAction icon="zap" label="Can I afford it?" onPress={() => router.push('/simulator/new')} accent />
        <QuickAction icon="refresh-cw" label="Update balance" onPress={() => router.push('/balance')} />
        <QuickAction icon="sliders" label="What if…" onPress={() => router.push('/scenarios')} />
      </View>

      {/* 30-day outlook */}
      <Section title="Next 30 days" action="Forecast" onAction={() => router.push('/forecast')}>
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.md }}>
            <Badge tone={status.tone} label={status.text} />
            <Txt v="caption" c={colors.text2}>
              {f30.mode === 'base' ? 'Base forecast' : f30.mode === 'conservative' ? 'Conservative' : 'Optimistic'}
            </Txt>
          </View>
          {!hide ? (
            <LineChart
              series={[{ key: 'bal', values: series, color: colors.accent, fill: true }]}
              labels={labels}
              height={140}
              refs={[{ value: (pos.protected + pos.reserve) / 100, color: colors.warning, label: 'Reserve + set aside' }]}
              formatValue={(v) => fmt.money(Math.round(v * 100))}
              markers={lowIdx >= 0 ? [{ index: lowIdx, color: m.liquid.min < 0 ? colors.negative : colors.warning }] : []}
              accessibilityLabel={`Projected liquid balance over 30 days. Lowest ${fmt.money(m.liquid.min)} on ${fmt.date(m.liquid.minDate)}. Ends at ${fmt.money(m.endLiquid)}.`}
            />
          ) : (
            <Txt v="small" c={colors.text2}>
              Balances are hidden.
            </Txt>
          )}
          <View style={{ flexDirection: 'row', marginTop: space.md }}>
            <Mini label="Lowest point" value={fmt.money(m.liquid.min)} sub={fmt.short(m.liquid.minDate)} color={m.liquid.min < 0 ? colors.negative : colors.text} />
            <Mini label="In 30 days" value={fmt.money(m.endLiquid)} sub={`${m.endLiquid >= f30.startingLiquid ? '+' : ''}${fmt.money(m.endLiquid - f30.startingLiquid)}`} />
            <Mini label="Next payday" value={payday ? fmt.money(payday.amount) : '—'} sub={payday ? relativeDays(payday.date, today) : 'None scheduled'} color={colors.positive} />
          </View>
        </Card>
      </Section>

      {/* Alerts */}
      {alerts.length ? (
        <Section title="Needs your attention" action={alerts.length > 2 ? `All ${alerts.length}` : undefined} onAction={() => router.push('/alerts')}>
          {alerts.slice(0, 2).map((a) => (
            <AlertCard key={a.key} alert={a} compact />
          ))}
        </Section>
      ) : null}

      {/* Upcoming */}
      <Section title="Coming up" subtitle="Next 14 days" action="Calendar" onAction={() => router.push('/forecast/calendar')}>
        <Card padded={false} style={{ paddingHorizontal: space.lg }}>
          {upcoming.length ? (
            upcoming.slice(0, 6).map((u, i) => (
              <View key={u.key}>
                {i ? <Divider /> : null}
                <UpcomingRow item={u} onPress={() => setPaying(u)} />
              </View>
            ))
          ) : (
            <Txt v="small" c={colors.text2} style={{ paddingVertical: space.lg }}>
              Nothing scheduled in the next two weeks.
            </Txt>
          )}
        </Card>
        {upcoming.length > 6 ? <Button title={`${upcoming.length - 6} more`} variant="ghost" small onPress={() => router.push('/forecast/calendar')} style={{ marginTop: space.sm }} /> : null}
      </Section>

      {/* This month */}
      <Section title={`${fmt.month(month.period, true)} so far`} action="Reports" onAction={() => router.push('/reports')}>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <SummaryTile label="Income" value={fmt.money(month.income)} color={colors.positive} icon="arrow-down-left" />
          <SummaryTile label="Spending" value={fmt.money(month.spending)} icon="arrow-up-right" />
          <SummaryTile label="Net" value={`${month.net >= 0 ? '+' : ''}${fmt.money(month.net)}`} color={month.net < 0 ? colors.negative : colors.text} icon="activity" />
        </View>
      </Section>

      {/* Goals */}
      {goals.length ? (
        <Section title="Goals" action="All goals" onAction={() => router.push('/goals')}>
          <Card>
            {goals.map((g, i) => (
              <View key={g.goal.id} style={{ marginTop: i ? space.lg : 0 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                  <Txt v="bodyMedium" numberOfLines={1} style={{ flex: 1 }}>
                    {g.goal.name}
                  </Txt>
                  <Txt v="num" c={colors.text2}>
                    {fmt.money(g.goal.allocated, { compact: true })} / {fmt.money(g.goal.target, { compact: true })}
                  </Txt>
                </View>
                <ProgressBar value={g.progress} color={g.status === 'behind' ? colors.warning : colors.accent2} label={`${g.goal.name} ${Math.round(g.progress * 100)}%`} />
                <Txt v="caption" c={g.status === 'behind' ? colors.warning : colors.muted} style={{ marginTop: 4 }}>
                  {g.status === 'complete' ? 'Complete' : g.status === 'behind' ? 'Behind schedule' : g.status === 'on_track' ? 'On track' : g.status === 'no_plan' ? 'No contribution plan' : 'No target date'}
                  {g.projectedCompletion ? ` · reached around ${fmt.month(g.projectedCompletion.slice(0, 7))}` : ''}
                </Txt>
              </View>
            ))}
          </Card>
        </Section>
      ) : null}

      {/* Net worth + health */}
      <Section title="Big picture">
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <SummaryTile label="Net worth" value={fmt.money(nw.netWorth, { compact: true })} sub={`${fmt.money(nw.assets, { compact: true })} assets · ${fmt.money(nw.liabilities, { compact: true })} debt`} onPress={() => router.push('/networth')} icon="pie-chart" />
          <Card style={{ flex: 1 }} onPress={() => router.push('/health')} accessibilityLabel={`Financial health: ${health.summary}`}>
            <Txt v="caption" c={colors.text2}>
              Financial health
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
              {(['strong', 'stable', 'attention', 'at_risk'] as const).filter((k) => health.counts[k]).map((k) => (
                <HealthBadge key={k} status={k} small />
              ))}
            </View>
            <Txt v="caption" c={colors.muted} style={{ marginTop: 6 }} numberOfLines={3}>
              {health.summary}
            </Txt>
          </Card>
        </View>
      </Section>

      <Txt v="caption" c={colors.muted} style={{ marginTop: space.xxl }}>
        {BRAND.disclaimer}
      </Txt>
      <MarkPaidSheet item={paying} onClose={() => setPaying(null)} />
    </Screen>
  );
}

function Legendish({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: color }} />
        <Txt v="caption" c={colors.text2}>
          {label}
        </Txt>
      </View>
      <Txt v="num" style={{ marginTop: 2 }} numberOfLines={1}>
        {value}
      </Txt>
    </View>
  );
}

function Mini({ label, value, sub, color = colors.text }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <Txt v="caption" c={colors.text2}>
        {label}
      </Txt>
      <Txt v="amountS" c={color} numberOfLines={1} style={{ marginTop: 2 }}>
        {value}
      </Txt>
      {sub ? (
        <Txt v="caption" c={colors.muted} numberOfLines={1}>
          {sub}
        </Txt>
      ) : null}
    </View>
  );
}
