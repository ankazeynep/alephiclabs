import React, { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { FormScreen } from '../../ui/Screen';
import { Button } from '../../ui/core';
import { MoneyField, ScheduleFields, SegmentField, SelectField, TextField, ToggleRow } from '../../ui/fields';
import { space } from '../../theme/tokens';
import { useApp, useData } from '../../state/store';
import { useToday } from '../../state/derived';
import { blankObligation, categoryOptions, defaultAccountId, paymentAccountOptions } from '../../state/factories';
import type { ObligationKind } from '../../domain/types';
import { confirm } from '../../lib/confirm';
import { haptic } from '../../lib/haptics';

export default function ObligationForm() {
  const { id, kind } = useLocalSearchParams<{ id?: string; kind?: ObligationKind }>();
  const data = useData();
  const today = useToday();
  const existing = data.obligations.find((x) => x.id === id);
  const [o, setO] = useState(() => existing ?? blankObligation(today, defaultAccountId(data), kind ?? 'bill'));
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    if (!o.name.trim()) return setError('Give it a name.');
    if (!o.amount) return setError('Enter the amount.');
    useApp.getState().upsert('obligations', { ...o, name: o.name.trim() });
    haptic('success');
    router.back();
  };
  const del = async () => {
    if (!existing) return;
    if (await confirm(`Delete ${existing.name}?`, 'Payments already recorded are kept. Future occurrences leave the forecast. To stop it from a date instead, set an end date.', 'Delete', true)) {
      useApp.getState().remove('obligations', existing.id);
      router.back();
    }
  };
  const sub = o.kind === 'subscription';
  return (
    <FormScreen title={existing ? `Edit ${sub ? 'subscription' : 'bill'}` : sub ? 'New subscription' : 'New bill'} onSave={save}>
      <SegmentField value={o.kind} options={[{ key: 'bill' as ObligationKind, label: 'Bill' }, { key: 'subscription' as ObligationKind, label: 'Subscription' }, { key: 'other' as ObligationKind, label: 'Other' }]} onChange={(k) => setO({ ...o, kind: k, categoryId: k === 'subscription' && o.categoryId === 'utilities' ? 'subscriptions' : o.categoryId })} />
      <TextField label="Name" value={o.name} onChangeText={(name) => { setO({ ...o, name }); setError(null); }} placeholder={sub ? 'Music streaming' : 'Electricity'} error={error} />
      <MoneyField label={o.variable ? 'Typical amount (estimate)' : 'Amount'} value={o.amount || null} onChange={(v) => setO({ ...o, amount: v ?? 0 })} />
      <ToggleRow label="Amount varies" hint="For utilities and similar bills. Conservative forecasts assume 10% more." value={o.variable} onChange={(variable) => setO({ ...o, variable })} />
      <ScheduleFields value={o.schedule} onChange={(schedule) => setO({ ...o, schedule })} dateLabel="Next due date" />
      <SelectField label="Category" value={o.categoryId} options={categoryOptions(data)} onChange={(categoryId) => setO({ ...o, categoryId, essential: data.categories.find((c) => c.id === categoryId)?.essential ?? o.essential })} />
      <SelectField label="Paid from" value={o.accountId} options={paymentAccountOptions(data)} onChange={(accountId) => setO({ ...o, accountId })} />
      <ToggleRow label="Essential" hint="Needed to live. Used for emergency fund coverage and stress tests." value={o.essential} onChange={(essential) => setO({ ...o, essential })} />
      <ToggleRow label="Active" hint="Pause to leave it out of forecasts." value={o.active} onChange={(active) => setO({ ...o, active })} />
      <TextField label="Notes" value={o.notes ?? ''} onChangeText={(notes) => setO({ ...o, notes })} multiline placeholder="Optional" />
      {existing ? <Button title="Delete" variant="destructive" icon="trash-2" onPress={del} style={{ marginTop: space.lg }} /> : null}
    </FormScreen>
  );
}
