import React, { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { FormScreen } from '../../ui/Screen';
import { Note } from '../../ui/core';
import { Disclosure, MoneyField, SelectField, TextField, ToggleRow } from '../../ui/fields';
import { space } from '../../theme/tokens';
import { useApp, useData } from '../../state/store';
import { useBalances, useToday } from '../../state/derived';
import { blankAccount } from '../../state/factories';
import { ACCOUNT_TYPE_LABELS, accountDefaults } from '../../domain/defaults';
import type { AccountType } from '../../domain/types';
import { nowStamp } from '../../domain/ids';
import { haptic } from '../../lib/haptics';

export default function AccountForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const data = useData();
  const today = useToday();
  const balances = useBalances();
  const existing = data.accounts.find((a) => a.id === id);
  const [a, setA] = useState(() => existing ?? blankAccount(today, 'checking', data.prefs.currency));
  const currentBalance = existing ? balances[existing.id] ?? 0 : a.openingBalance;
  const [balance, setBalance] = useState<number | null>(existing ? (existing.type === 'credit_card' ? Math.abs(currentBalance) : currentBalance) : null);
  const [error, setError] = useState<string | null>(null);
  const card = a.type === 'credit_card';

  const save = () => {
    if (!a.name.trim()) return setError('Give the account a name.');
    const signed = card ? -Math.abs(balance ?? 0) : balance ?? 0;
    if (existing) {
      useApp.getState().upsert('accounts', { ...a, name: a.name.trim() });
      if (signed !== currentBalance) useApp.getState().updateBalance(a.id, signed, 'Balance corrected');
    } else {
      useApp.getState().upsert('accounts', { ...a, name: a.name.trim(), openingBalance: signed, openingDate: today, openingSetAt: nowStamp() });
    }
    haptic('success');
    router.back();
  };

  return (
    <FormScreen title={existing ? 'Edit account' : 'New account'} onSave={save}>
      <TextField label="Name" value={a.name} onChangeText={(name) => { setA({ ...a, name }); setError(null); }} placeholder="Everyday checking" error={error} />
      <SelectField label="Type" value={a.type} options={(Object.keys(ACCOUNT_TYPE_LABELS) as AccountType[]).map((k) => ({ key: k, label: ACCOUNT_TYPE_LABELS[k] }))} onChange={(type) => setA({ ...a, type, ...accountDefaults(type), earmarked: type === 'savings' ? a.earmarked : false })} />
      <MoneyField label={card ? 'Amount owed today' : 'Balance today'} value={balance} onChange={setBalance} allowNegative={!card} hint={existing ? 'Changing this records a balance adjustment dated today, so past history stays intact.' : card ? 'Enter what you owe as a positive number.' : undefined} />
      {card ? <MoneyField label="Credit limit" value={a.creditLimit ?? null} onChange={(creditLimit) => setA({ ...a, creditLimit })} hint="Shown for reference only. It is never counted as money you have." /> : null}
      <TextField label="Institution" value={a.institution ?? ''} onChangeText={(institution) => setA({ ...a, institution })} placeholder="Optional" />
      <Disclosure title="How this account is counted" initiallyOpen={!!existing}>
        <ToggleRow label="Counts as spendable cash" hint="Included in your liquid balance and forecasts." value={a.includeInLiquid} onChange={(includeInLiquid) => setA({ ...a, includeInLiquid })} disabled={card} />
        <ToggleRow label="Include in net worth" value={a.includeInNetWorth} onChange={(includeInNetWorth) => setA({ ...a, includeInNetWorth })} />
        <ToggleRow label="Money set aside" hint="The whole balance is reserved (for example an emergency fund account) and is not available to spend." value={a.earmarked} onChange={(earmarked) => setA({ ...a, earmarked })} disabled={!a.includeInLiquid} />
      </Disclosure>
      <TextField label="Notes" value={a.notes ?? ''} onChangeText={(notes) => setA({ ...a, notes })} multiline placeholder="Optional" />
      <Note style={{ marginTop: space.sm }}>Amounts are in {data.prefs.currency}. Foresight does not convert between currencies.</Note>
    </FormScreen>
  );
}
