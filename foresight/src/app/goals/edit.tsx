import React, { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { FormScreen } from '../../ui/Screen';
import { Button } from '../../ui/core';
import { DateField, Disclosure, MoneyField, ScheduleFields, SegmentField, SelectField, TextField, ToggleRow } from '../../ui/fields';
import { space } from '../../theme/tokens';
import { useApp, useData } from '../../state/store';
import { useToday } from '../../state/derived';
import { blankGoal, liquidAccountOptions, accountOptions } from '../../state/factories';
import type { GoalKind, Priority } from '../../domain/types';
import { addMonths } from '../../domain/dates';
import { confirm } from '../../lib/confirm';
import { haptic } from '../../lib/haptics';

const KINDS: Record<GoalKind, { label: string; icon: string }> = {
  emergency: { label: 'Emergency fund', icon: 'umbrella' },
  vacation: { label: 'Vacation', icon: 'map' },
  car: { label: 'Car', icon: 'truck' },
  home: { label: 'Home', icon: 'home' },
  education: { label: 'Education', icon: 'book-open' },
  medical: { label: 'Medical', icon: 'activity' },
  purchase: { label: 'Major purchase', icon: 'shopping-bag' },
  custom: { label: 'Other', icon: 'target' },
};

export default function GoalForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const data = useData();
  const today = useToday();
  const existing = data.goals.find((g) => g.id === id);
  const [g, setG] = useState(() => existing ?? blankGoal(today, (data.accounts.find((a) => a.type === 'savings') ?? data.accounts[0])?.id ?? ''));
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    if (!g.name.trim()) return setError('Give the goal a name.');
    if (!g.target) return setError('Set a target amount.');
    if (!g.accountId) return setError('Choose where the money is held.');
    const goals = g.isEmergencyFund ? data.goals.map((x) => (x.id !== g.id && x.isEmergencyFund ? { ...x, isEmergencyFund: false } : x)) : null;
    if (goals) useApp.getState().upsertMany('goals', goals.filter((x) => x.id !== g.id));
    useApp.getState().upsert('goals', { ...g, name: g.name.trim(), icon: KINDS[g.kind].icon });
    haptic('success');
    router.back();
  };
  const del = async () => {
    if (!existing) return;
    if (await confirm('Delete goal?', 'The money stays in its account and becomes available to spend in forecasts.', 'Delete', true)) {
      useApp.getState().remove('goals', existing.id);
      router.back();
    }
  };

  return (
    <FormScreen title={existing ? 'Edit goal' : 'New goal'} onSave={save}>
      <TextField label="Name" value={g.name} onChangeText={(name) => { setG({ ...g, name }); setError(null); }} placeholder="Summer trip" error={error} />
      <SelectField label="Type" value={g.kind} options={(Object.keys(KINDS) as GoalKind[]).map((k) => ({ key: k, label: KINDS[k].label, icon: KINDS[k].icon as any }))} onChange={(kind) => setG({ ...g, kind, isEmergencyFund: kind === 'emergency' ? true : g.isEmergencyFund })} />
      <MoneyField label="Target amount" value={g.target || null} onChange={(v) => setG({ ...g, target: v ?? 0 })} />
      <MoneyField label="Already set aside" value={g.allocated || null} onChange={(v) => setG({ ...g, allocated: v ?? 0, allocatedAsOf: today })} hint="Part of the account balance reserved for this goal." />
      <SelectField label="Held in" value={g.accountId} options={liquidAccountOptions(data).concat(accountOptions(data, (a) => a.type === 'investment'))} onChange={(accountId) => setG({ ...g, accountId })} />
      <DateField label="Target date" optional value={g.targetDate ?? null} onChange={(targetDate) => setG({ ...g, targetDate })} minimumDate={today} />
      <SegmentField label="Priority" value={g.priority} options={[{ key: 'high' as Priority, label: 'High' }, { key: 'medium' as Priority, label: 'Medium' }, { key: 'low' as Priority, label: 'Low' }]} onChange={(priority) => setG({ ...g, priority })} />
      <ToggleRow label="Regular contributions" value={!!g.contribution} onChange={(on) => setG({ ...g, contribution: on ? { amount: 0, schedule: { frequency: 'monthly', start: addMonths(today, 0) }, sourceAccountId: null } : null })} />
      {g.contribution ? (
        <>
          <MoneyField label="Contribution" value={g.contribution.amount || null} onChange={(v) => setG({ ...g, contribution: { ...g.contribution!, amount: v ?? 0 } })} />
          <ScheduleFields value={g.contribution.schedule} onChange={(schedule) => setG({ ...g, contribution: { ...g.contribution!, schedule } })} dateLabel="Next contribution" allowOnce={false} />
          <SelectField label="Moved from" hint="Choose the same account to simply earmark more of its balance." value={g.contribution.sourceAccountId ?? g.accountId} options={liquidAccountOptions(data)} onChange={(v) => setG({ ...g, contribution: { ...g.contribution!, sourceAccountId: v === g.accountId ? null : v } })} />
        </>
      ) : null}
      <Disclosure title="More">
        <ToggleRow label="This is my emergency fund" hint="Used for emergency fund coverage. Only one goal can be the emergency fund." value={g.isEmergencyFund} onChange={(isEmergencyFund) => setG({ ...g, isEmergencyFund })} />
        <TextField label="Notes" value={g.notes ?? ''} onChangeText={(notes) => setG({ ...g, notes })} multiline />
      </Disclosure>
      {existing ? <Button title="Delete goal" variant="destructive" icon="trash-2" onPress={del} style={{ marginTop: space.lg }} /> : null}
    </FormScreen>
  );
}
