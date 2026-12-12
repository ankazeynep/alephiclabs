import React, { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Button, Card, Glass, IconButton, KeyValue, Note, ProgressBar, Section, Txt } from '../../ui/core';
import { MoneyField, SegmentField } from '../../ui/fields';
import { Sheet } from '../../ui/Sheet';
import { colors, gradients, space } from '../../theme/tokens';
import { useApp, useData } from '../../state/store';
import { useFormat, useToday } from '../../state/derived';
import { goalProgress } from '../../domain/planning';
import { describeSchedule } from '../../domain/schedule';
import { nowStamp } from '../../domain/ids';
import { haptic } from '../../lib/haptics';

export default function GoalDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const [adjust, setAdjust] = useState(false);
  const [mode, setMode] = useState<'add' | 'withdraw'>('add');
  const [amount, setAmount] = useState<number | null>(null);
  const g = data.goals.find((x) => x.id === id);
  if (!g) return <Screen back title="Goal"><Note>This goal no longer exists.</Note></Screen>;
  const p = goalProgress(g, today);
  const faster = g.contribution ? goalProgress(g, today, 1.25) : null;
  const acc = data.accounts.find((a) => a.id === g.accountId);

  const apply = () => {
    if (!amount) return;
    const allocated = Math.max(0, g.allocated + (mode === 'add' ? amount : -amount));
    useApp.getState().upsert('goals', { ...g, allocated, allocatedAsOf: today > g.allocatedAsOf ? today : g.allocatedAsOf, updatedAt: nowStamp() });
    haptic('success');
    setAdjust(false);
    setAmount(null);
  };

  return (
    <Screen back eyebrow={g.isEmergencyFund ? 'Emergency fund' : 'Goal'} title={g.name} right={<IconButton name="edit-2" label="Edit goal" onPress={() => router.push({ pathname: '/goals/edit', params: { id: g.id } })} />}>
      <Glass gradient={gradients.hero}>
        <Txt v="label" c={colors.text2}>
          Set aside
        </Txt>
        <Txt v="hero" style={{ marginTop: 4 }}>
          {fmt.money(g.allocated)}
        </Txt>
        <Txt v="small" c={colors.text2}>
          of {fmt.money(g.target)} · {Math.round(p.progress * 100)}%
        </Txt>
        <View style={{ marginTop: space.md }}>
          <ProgressBar value={p.progress} color={p.status === 'behind' ? colors.warning : colors.accent2} height={8} label="Goal progress" />
        </View>
        <Button title="Adjust amount set aside" small variant="secondary" icon="sliders" style={{ marginTop: space.lg, alignSelf: 'flex-start' }} onPress={() => setAdjust(true)} />
      </Glass>

      {p.status === 'behind' && p.requiredMonthly ? (
        <Note tone="warning" style={{ marginTop: space.lg }}>
          To reach it by {fmt.date(g.targetDate!, { year: true })} you would need about {fmt.money(p.requiredMonthly)} a month, compared with {fmt.money(p.monthlyContribution)} planned.
        </Note>
      ) : null}

      <Section title="Plan">
        <Card>
          <KeyValue label="Remaining" value={fmt.money(p.remaining)} strong />
          <KeyValue label="Target date" value={g.targetDate ? fmt.date(g.targetDate, { year: true }) : 'None'} />
          <KeyValue label="Contribution" value={g.contribution ? `${fmt.money(g.contribution.amount)} · ${describeSchedule(g.contribution.schedule)}` : 'None planned'} />
          <KeyValue label="Monthly equivalent" value={fmt.money(p.monthlyContribution)} />
          {p.requiredMonthly ? <KeyValue label="Needed per month" value={fmt.money(p.requiredMonthly)} valueColor={p.status === 'behind' ? colors.warning : colors.text} /> : null}
          <KeyValue label="Projected completion" value={p.projectedCompletion ? fmt.date(p.projectedCompletion, { year: true }) : 'Not projected'} />
          <KeyValue label="Held in" value={acc?.name ?? '—'} />
          <KeyValue label="Priority" value={g.priority[0].toUpperCase() + g.priority.slice(1)} hint="Lower-priority goals are listed first when a purchase would need savings" />
        </Card>
      </Section>
      {faster?.projectedCompletion && p.projectedCompletion && faster.projectedCompletion < p.projectedCompletion ? (
        <Note style={{ marginTop: space.md }}>Contributing 25% more would reach it around {fmt.date(faster.projectedCompletion, { year: true })}.</Note>
      ) : null}
      {g.notes ? <Txt v="small" c={colors.text2} style={{ marginTop: space.lg }}>{g.notes}</Txt> : null}

      <Sheet visible={adjust} onClose={() => setAdjust(false)} title="Adjust amount set aside" footer={<Button title="Apply" onPress={apply} disabled={!amount} />}>
        <SegmentField value={mode} options={[{ key: 'add', label: 'Add' }, { key: 'withdraw', label: 'Withdraw' }]} onChange={setMode} />
        <MoneyField label="Amount" value={amount} onChange={setAmount} autoFocus />
        <Txt v="small" c={colors.text2}>
          This changes how much of {acc?.name ?? 'the account'} is earmarked. It does not move money between accounts; record a transfer for that.
        </Txt>
      </Sheet>
    </Screen>
  );
}
