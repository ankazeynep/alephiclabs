import React, { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { FormScreen } from '../../ui/Screen';
import { Button, IconButton, Txt } from '../../ui/core';
import { DateField, Disclosure, MoneyField, ScheduleFields, SegmentField, SelectField, TextField, ToggleRow } from '../../ui/fields';
import { colors, space } from '../../theme/tokens';
import { useApp, useData } from '../../state/store';
import { useToday } from '../../state/derived';
import { blankIncome, defaultAccountId, liquidAccountOptions } from '../../state/factories';
import type { Certainty, IncomeType } from '../../domain/types';
import { addMonths } from '../../domain/dates';
import { confirm } from '../../lib/confirm';
import { haptic } from '../../lib/haptics';

const TYPES: Record<IncomeType, string> = { salary: 'Salary', freelance: 'Freelance', business: 'Business', bonus: 'Bonus', commission: 'Commission', rental: 'Rental', investment: 'Investment', other: 'Other' };
const CERT_HINT: Record<Certainty, string> = {
  confirmed: 'Contracted or reliably paid. Included in every forecast.',
  expected: 'Likely but not guaranteed. Excluded from conservative forecasts.',
  uncertain: 'Possible. Only included in optimistic forecasts.',
};

export default function IncomeForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const data = useData();
  const today = useToday();
  const existing = data.incomes.find((x) => x.id === id);
  const [inc, setInc] = useState(() => existing ?? blankIncome(today, defaultAccountId(data)));
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    if (!inc.name.trim()) return setError('Give this income a name.');
    if (!inc.amount) return setError('Enter the amount you receive.');
    if (!inc.accountId) return setError('Choose the account it is paid into.');
    useApp.getState().upsert('incomes', { ...inc, name: inc.name.trim(), changes: inc.changes.filter((c) => c.amount > 0).sort((a, b) => (a.effectiveDate < b.effectiveDate ? -1 : 1)) });
    haptic('success');
    router.back();
  };
  const del = async () => {
    if (!existing) return;
    if (await confirm('Delete income source?', 'Recorded transactions are kept. Future occurrences leave the forecast.', 'Delete', true)) {
      useApp.getState().remove('incomes', existing.id);
      router.back();
    }
  };

  return (
    <FormScreen title={existing ? 'Edit income' : 'New income'} onSave={save}>
      <TextField label="Name" value={inc.name} onChangeText={(name) => { setInc({ ...inc, name }); setError(null); }} placeholder="Salary" error={error} />
      <SelectField label="Type" value={inc.type} options={(Object.keys(TYPES) as IncomeType[]).map((k) => ({ key: k, label: TYPES[k] }))} onChange={(type) => setInc({ ...inc, type })} />
      <MoneyField label="Amount received (after tax)" value={inc.amount || null} onChange={(v) => setInc({ ...inc, amount: v ?? 0 })} />
      <ScheduleFields value={inc.schedule} onChange={(schedule) => setInc({ ...inc, schedule })} dateLabel="Next payment" />
      <SegmentField label="Certainty" hint={CERT_HINT[inc.certainty]} value={inc.certainty} options={[{ key: 'confirmed' as Certainty, label: 'Confirmed' }, { key: 'expected' as Certainty, label: 'Expected' }, { key: 'uncertain' as Certainty, label: 'Uncertain' }]} onChange={(certainty) => setInc({ ...inc, certainty })} />
      <SelectField label="Paid into" value={inc.accountId} options={liquidAccountOptions(data)} onChange={(accountId) => setInc({ ...inc, accountId })} />
      <ToggleRow label="Active" hint="Pause to leave it out of forecasts without deleting it." value={inc.active} onChange={(active) => setInc({ ...inc, active })} />
      <Disclosure title={`Future changes${inc.changes.length ? ` (${inc.changes.length})` : ''}`} initiallyOpen={inc.changes.length > 0}>
        <Txt v="small" c={colors.text2} style={{ marginBottom: space.md }}>
          A raise, reduced hours or a new rate from a given date.
        </Txt>
        {inc.changes.map((c, i) => (
          <View key={i} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-end' }}>
            <DateField style={{ flex: 1.2 }} label="From" value={c.effectiveDate} onChange={(d) => d && setInc({ ...inc, changes: inc.changes.map((x, j) => (j === i ? { ...x, effectiveDate: d } : x)) })} />
            <MoneyField style={{ flex: 1 }} label="New amount" value={c.amount || null} onChange={(v) => setInc({ ...inc, changes: inc.changes.map((x, j) => (j === i ? { ...x, amount: v ?? 0 } : x)) })} />
            <IconButton name="trash-2" label="Remove change" color={colors.muted} onPress={() => setInc({ ...inc, changes: inc.changes.filter((_, j) => j !== i) })} style={{ marginBottom: space.lg + 4 }} />
          </View>
        ))}
        <Button title="Add a change" icon="plus" small variant="secondary" onPress={() => setInc({ ...inc, changes: [...inc.changes, { effectiveDate: addMonths(today, 1), amount: inc.amount }] })} />
      </Disclosure>
      <TextField label="Notes" value={inc.notes ?? ''} onChangeText={(notes) => setInc({ ...inc, notes })} multiline placeholder="Optional" />
      {existing ? <Button title="Delete income source" variant="destructive" icon="trash-2" onPress={del} style={{ marginTop: space.lg }} /> : null}
    </FormScreen>
  );
}
