import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../ui/Screen';
import { Button, Card, Glass, KeyValue, Note, ProgressBar, Section, Txt } from '../ui/core';
import { MoneyField, NumberField, SegmentField } from '../ui/fields';
import { colors, gradients, space } from '../theme/tokens';
import { useApp, useData } from '../state/store';
import { memo, useFormat, useToday } from '../state/derived';
import { emergencyFund, goalProgress } from '../domain/planning';

export default function EmergencyFund() {
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const ef = memo(data, 'ef', () => emergencyFund(data));
  const t = data.prefs.emergencyTarget;
  const share = ef.target > 0 ? ef.current / ef.target : 0;
  const gp = ef.goal ? goalProgress(ef.goal, today) : null;
  return (
    <Screen back eyebrow="Plan" title="Emergency fund" subtitle="Money that keeps essentials paid if income stops.">
      <Glass gradient={gradients.hero}>
        <Txt v="label" c={colors.text2}>
          Covers essentials for
        </Txt>
        <Txt v="hero" style={{ marginTop: 4 }}>
          {ef.coverageMonths == null ? '—' : `${ef.coverageMonths.toFixed(1)} months`}
        </Txt>
        <Txt v="small" c={colors.text2}>
          {fmt.money(ef.current)} set aside · essentials about {fmt.money(ef.essentialMonthly, { cents: false })} a month
        </Txt>
        {ef.target > 0 ? (
          <View style={{ marginTop: space.md }}>
            <ProgressBar value={share} color={share >= 1 ? colors.positive : colors.accent2} height={8} label="Emergency fund progress" />
            <Txt v="caption" c={colors.text2} style={{ marginTop: 4 }}>
              {Math.round(Math.min(1, share) * 100)}% of {fmt.money(ef.target, { cents: false })} target{ef.remaining ? ` · ${fmt.money(ef.remaining, { cents: false })} to go` : ''}
            </Txt>
          </View>
        ) : null}
      </Glass>
      {!ef.goal ? (
        <Note tone="info" style={{ marginTop: space.lg }}>
          Mark a goal as your emergency fund, or create one, so this money is protected in forecasts and the simulator.
        </Note>
      ) : null}
      <Section title="Target">
        <Card>
          <SegmentField value={t.mode} options={[{ key: 'months', label: 'Months of essentials' }, { key: 'amount', label: 'Fixed amount' }]} onChange={(mode) => useApp.getState().setPrefs({ emergencyTarget: { ...t, mode } })} />
          {t.mode === 'months' ? (
            <NumberField label="Months" decimals={1} value={t.months} onChange={(months) => useApp.getState().setPrefs({ emergencyTarget: { ...t, months: Math.max(0, months ?? 0) } })} hint="Three to six months is a common rule of thumb, not advice for your situation." />
          ) : (
            <MoneyField label="Target amount" value={t.amount || null} onChange={(amount) => useApp.getState().setPrefs({ emergencyTarget: { ...t, amount: amount ?? 0 } })} />
          )}
        </Card>
      </Section>
      {gp ? (
        <Section title="Contributions">
          <Card>
            <KeyValue label="Per month" value={fmt.money(gp.monthlyContribution)} />
            <KeyValue label="Target reached" value={ef.remaining === 0 ? 'Reached' : ef.goal && gp.monthlyContribution > 0 ? (() => { const months = Math.ceil(ef.remaining / gp.monthlyContribution); return `In about ${months} month${months === 1 ? '' : 's'}`; })() : 'No contributions planned'} />
          </Card>
        </Section>
      ) : null}
      <Section title="How this is calculated">
        <Card>
          {ef.basis.map((b) => (
            <Txt key={b} v="small" c={colors.text2} style={{ marginBottom: 6 }}>
              • {b}
            </Txt>
          ))}
        </Card>
      </Section>
      <Button title={ef.goal ? 'Open emergency fund goal' : 'Create emergency fund goal'} variant="secondary" style={{ marginTop: space.lg }} onPress={() => (ef.goal ? router.push({ pathname: '/goals/[id]', params: { id: ef.goal.id } }) : router.push('/goals/edit'))} />
    </Screen>
  );
}
