import React, { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { FormScreen } from '../ui/Screen';
import { KeyValue, Card, Note } from '../ui/core';
import { MoneyField, SelectField, TextField } from '../ui/fields';
import { colors, space } from '../theme/tokens';
import { useApp, useData } from '../state/store';
import { useBalances, useFormat } from '../state/derived';
import { accountOptions, defaultAccountId } from '../state/factories';
import { haptic } from '../lib/haptics';

/** Reconcile an account with its real balance by recording the difference as an adjustment. */
export default function UpdateBalance() {
  const params = useLocalSearchParams<{ accountId?: string }>();
  const data = useData();
  const fmt = useFormat();
  const balances = useBalances();
  const [accountId, setAccountId] = useState(params.accountId ?? defaultAccountId(data));
  const acc = data.accounts.find((a) => a.id === accountId);
  const card = acc?.type === 'credit_card';
  const current = balances[accountId] ?? 0;
  const [value, setValue] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const signed = value == null ? null : card ? -Math.abs(value) : value;
  const diff = signed == null ? 0 : signed - current;

  const save = () => {
    if (signed == null || !acc) return;
    useApp.getState().updateBalance(acc.id, signed, note.trim() || undefined);
    haptic('success');
    router.back();
  };

  return (
    <FormScreen title="Update balance" onSave={save} saveDisabled={signed == null || diff === 0}>
      <SelectField label="Account" value={accountId} options={accountOptions(data)} onChange={(v) => { setAccountId(v); setValue(null); }} />
      <Card style={{ marginBottom: space.lg }}>
        <KeyValue label="Balance in Foresight" value={fmt.money(card ? Math.abs(current) : current, { always: true })} />
        {signed != null ? <KeyValue label="Difference" value={`${diff > 0 ? '+' : ''}${fmt.money(diff, { always: true })}`} valueColor={diff === 0 ? colors.text2 : diff > 0 ? colors.positive : colors.negative} /> : null}
      </Card>
      <MoneyField label={card ? 'Actual amount owed' : 'Actual balance'} value={value} onChange={setValue} allowNegative={!card} autoFocus large />
      <TextField label="Note" value={note} onChangeText={setNote} placeholder="Balance update" />
      <Note>The difference is recorded as a balance adjustment dated today. It is not counted as income or spending.</Note>
    </FormScreen>
  );
}
