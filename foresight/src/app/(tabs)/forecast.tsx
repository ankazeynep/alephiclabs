import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Badge, Button, Card, Divider, EmptyState, Glass, IconButton, ListRow, Note, Section, Segmented, Txt } from '../../ui/core';
import { WorkspaceBadge } from '../../ui/finance';
import { BarChart, Legend, LineChart } from '../../charts';
import { colors, gradients, space } from '../../theme/tokens';
import { useApp, useData } from '../../state/store';
import { useForecast, useFormat, usePosition, useToday } from '../../state/derived';
import { HORIZON_OPTIONS } from '../../domain/defaults';
import type { ForecastMode, HorizonKey } from '../../domain/types';
import { MODE_HINTS, MODE_LABELS } from '../../state/labels';
import type { ForecastMonth } from '../../domain/forecast';

const MONTH_STATUS: Record<ForecastMonth['status'], { tone: 'positive' | 'warning' | 'negative'; label: string }> = {
  ok: { tone: 'positive', label: 'On track' },
  reserve: { tone: 'warning', label: 'Below reserve' },
  protected: { tone: 'warning', label: 'Uses savings' },
  gap: { tone: 'negative', label: 'Funding gap' },
};

export default function Forecast() {
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const pos = usePosition();
  const [horizon, setHorizon] = useState<HorizonKey>(data.prefs.horizon);
  const mode = data.prefs.forecastMode;
  const f = useForecast({ horizon, mode });
  const [showAssumptions, setShowAssumptions] = useState(false);
  const m = f.metrics;

  if (!data.accounts.length) {
    return (
      <Screen tab title="Forecast">
        <EmptyState icon="trending-up" title="Nothing to forecast yet" body="Add an account balance, your income and regular bills to see your future cash flow." action="Add account" onAction={() => router.push('/accounts/edit')} />
      </Screen>
    );
  }

  // Thin daily points for long horizons so the chart stays responsive.
  const step = f.days.length > 400 ? 3 : f.days.length > 200 ? 2 : 1;
  const days = f.days.filter((_, i) => i % step === 0 || i === f.days.length - 1);
  const values = days.map((d) => d.low / 100);
  const labels = days.map((d) => fmt.short(d.date));
  const lowIdx = days.findIndex((d) => d.date >= m.liquid.minDate);
  const months = f.months;
  const hasIncome = data.incomes.some((i) => i.active);

  return (
    <Screen
      tab
      title="Forecast"
      subtitle={`${fmt.date(f.start)} – ${fmt.date(f.end, { year: true })}`}
      right={
        <>
          <WorkspaceBadge />
          <IconButton name="calendar" label="Cash flow calendar" onPress={() => router.push('/forecast/calendar')} color={colors.text2} />
        </>
      }
    >
      <Segmented small options={HORIZON_OPTIONS.map((h) => ({ key: h.key, label: h.label.replace(' months', 'm').replace(' days', 'd') }))} value={horizon} onChange={setHorizon} />
      <Segmented
        small
        style={{ marginTop: space.sm }}
        options={(['conservative', 'base', 'optimistic'] as ForecastMode[]).map((k) => ({ key: k, label: MODE_LABELS[k] }))}
        value={mode}
        onChange={(v) => useApp.getState().setPrefs({ forecastMode: v })}
      />
      <Txt v="caption" c={colors.muted} style={{ marginTop: 6 }}>
        {MODE_HINTS[mode]}
      </Txt>

      {!hasIncome ? (
        <Note tone="warning" style={{ marginTop: space.lg }}>
          No active income is recorded, so this forecast only shows money going out.
        </Note>
      ) : null}

      <Glass gradient={gradients.forecast} style={{ marginTop: space.lg }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Txt v="label" c={colors.text2}>
              Projected balance on {fmt.short(f.end)}
            </Txt>
            <Txt v="hero" style={{ marginTop: 4 }} c={m.endLiquid < 0 ? colors.negative : colors.text} numberOfLines={1} adjustsFontSizeToFit>
              {fmt.money(m.endLiquid)}
            </Txt>
            <Txt v="small" c={colors.text2}>
              {m.endLiquid >= f.startingLiquid ? '+' : ''}
              {fmt.money(m.endLiquid - f.startingLiquid)} from today’s {fmt.money(f.startingLiquid)}
            </Txt>
          </View>
        </View>
        <View style={{ marginTop: space.lg }}>
          {!fmt.hidden ? (
            <LineChart
              series={[{ key: 'low', values, color: colors.accent, fill: true }]}
              labels={labels}
              height={190}
              refs={[{ value: (pos.protected + f.reserve) / 100, color: colors.warning, label: 'Reserve + set aside' }]}
              markers={lowIdx >= 0 ? [{ index: lowIdx, color: m.liquid.min < 0 ? colors.negative : colors.warning }] : []}
              formatValue={(v) => fmt.money(Math.round(v * 100))}
              accessibilityLabel={`Daily lowest liquid balance from ${fmt.date(f.start)} to ${fmt.date(f.end)}. Lowest ${fmt.money(m.liquid.min)} on ${fmt.date(m.liquid.minDate)}. Ends at ${fmt.money(m.endLiquid)}.`}
            />
          ) : (
            <Txt v="small" c={colors.text2}>
              Balances are hidden.
            </Txt>
          )}
          <Legend
            items={[
              { label: 'Daily low point', color: colors.accent },
              { label: 'Reserve + money set aside', color: colors.warning, dashed: true },
            ]}
          />
        </View>
      </Glass>

      <Section title="Key dates">
        <Card padded={false} style={{ paddingHorizontal: space.lg }}>
          <ListRow icon="arrow-down" iconColor={m.liquid.min < 0 ? colors.negative : colors.text2} title="Lowest balance" subtitle={fmt.date(m.liquid.minDate, { weekday: true })} value={fmt.money(m.liquid.min)} valueColor={m.liquid.min < 0 ? colors.negative : colors.text} />
          <Divider />
          <ListRow
            icon="alert-octagon"
            iconColor={m.liquid.firstBreach ? colors.negative : colors.positive}
            title="Funding gap"
            subtitle={m.liquid.firstBreach ? `Starts ${fmt.date(m.liquid.firstBreach)} · largest shortfall ${fmt.money(m.maxGap)}${m.liquid.recovery ? ` · recovers ${fmt.short(m.liquid.recovery)}` : ''}` : 'Cash never runs out in this forecast'}
            value={m.liquid.firstBreach ? `${m.liquid.breachDays} days` : 'None'}
            valueColor={m.liquid.firstBreach ? colors.negative : colors.positive}
          />
          <Divider />
          <ListRow
            icon="lock"
            iconColor={m.unallocated.firstBreach ? colors.warning : colors.positive}
            title="Savings touched"
            subtitle={m.unallocated.firstBreach ? `From ${fmt.date(m.unallocated.firstBreach)}: cash dips into money set aside for goals` : 'Money set aside stays untouched'}
            value={m.unallocated.firstBreach ? `${m.unallocated.breachDays} days` : 'No'}
            valueColor={m.unallocated.firstBreach ? colors.warning : colors.positive}
          />
          <Divider />
          <ListRow
            icon="shield"
            iconColor={m.available.firstBreach ? colors.warning : colors.positive}
            title="Below your reserve"
            subtitle={m.available.firstBreach ? `First on ${fmt.date(m.available.firstBreach)}${m.available.recovery ? ` · back above on ${fmt.short(m.available.recovery)}` : ' · does not recover in this period'}` : `Stays above your ${fmt.money(f.reserve)} reserve`}
            value={m.available.firstBreach ? `${m.available.breachDays} days` : 'Never'}
            valueColor={m.available.firstBreach ? colors.warning : colors.positive}
          />
        </Card>
      </Section>

      <Section title="Month by month" subtitle="A month can end positive and still have a gap in the middle. The status uses the lowest day of each month.">
        {months.length > 1 ? (
          <Card style={{ marginBottom: space.md }}>
            <BarChart
              groups={months.map((mo) => ({ label: fmt.month(mo.period).slice(0, 3), values: [{ value: mo.income / 100, color: colors.positive }, { value: -(mo.expenses + mo.debt + mo.savings + mo.oneTime) / 100, color: colors.accent }] }))}
              accessibilityLabel={`Income and outflow per month. ${months.map((mo) => `${fmt.month(mo.period)}: in ${fmt.money(mo.income)}, out ${fmt.money(mo.expenses + mo.debt + mo.savings + mo.oneTime)}`).join('. ')}`}
            />
            <Legend items={[{ label: 'Money in', color: colors.positive }, { label: 'Money out (incl. savings)', color: colors.accent }]} />
          </Card>
        ) : null}
        <Card padded={false} style={{ paddingHorizontal: space.lg }}>
          {months.map((mo, i) => {
            const st = MONTH_STATUS[mo.status];
            return (
              <View key={mo.period}>
                {i ? <Divider /> : null}
                <ListRow
                  title={fmt.month(mo.period, true)}
                  subtitle={
                    <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', marginTop: 3, flexWrap: 'wrap' }}>
                      <Badge tone={st.tone} label={st.label} small />
                      <Txt v="caption" c={colors.muted}>
                        Low {fmt.money(mo.low)} on {fmt.short(mo.lowDate)}
                      </Txt>
                    </View>
                  }
                  value={`${mo.net >= 0 ? '+' : ''}${fmt.money(mo.net)}`}
                  valueColor={mo.net < 0 ? colors.negative : colors.text}
                  meta={`Ends ${fmt.money(mo.closing, { compact: true })}`}
                  onPress={() => router.push({ pathname: '/forecast/month', params: { period: mo.period } })}
                />
              </View>
            );
          })}
        </Card>
      </Section>

      <Section title="Explore">
        <View style={{ gap: space.sm }}>
          <Button title="Cash flow calendar" icon="calendar" variant="secondary" onPress={() => router.push('/forecast/calendar')} />
          <Button title="Scenario Lab: what if…" icon="sliders" variant="secondary" onPress={() => router.push('/scenarios')} />
          <Button title="Actual vs forecast" icon="git-commit" variant="secondary" onPress={() => router.push('/actual-vs-forecast')} />
        </View>
      </Section>

      <Section title="Assumptions" action={showAssumptions ? 'Hide' : 'Show'} onAction={() => setShowAssumptions(!showAssumptions)}>
        {showAssumptions ? (
          <Card>
            {f.assumptions.map((a) => (
              <Txt key={a} v="small" c={colors.text2} style={{ marginBottom: 6 }}>
                • {a}
              </Txt>
            ))}
            <Button title="Edit forecast settings" small variant="ghost" onPress={() => router.push('/settings')} style={{ alignSelf: 'flex-start', marginTop: space.sm }} />
          </Card>
        ) : (
          <Txt v="small" c={colors.text2}>
            {f.assumptions.length} assumptions shape this forecast. It is an estimate, not a guarantee.
          </Txt>
        )}
      </Section>
      <Txt v="caption" c={colors.muted} style={{ marginTop: space.xl }}>
        Today is {fmt.date(today)}. The chart shows each day’s low point, after payments and before same-day income.
      </Txt>
    </Screen>
  );
}
