import React, { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { FormScreen } from '../../ui/Screen';
import { Button, Note } from '../../ui/core';
import { DateField, Disclosure, MoneyField, NumberField, ScheduleFields, SegmentField, SelectField, TextField } from '../../ui/fields';
import { space } from '../../theme/tokens';
import { useApp, useData } from '../../state/store';
import { useToday } from '../../state/derived';
import { accountOptions, blankDebt, defaultAccountId, paymentAccountOptions } from '../../state/factories';
import { DEBT_LABELS } from '../../state/labels';
import type { DebtType, InterestModel } from '../../domain/types';
import { confirm } from '../../lib/confirm';
import { haptic } from '../../lib/haptics';

export default function DebtForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const data = useData();
  const today = useToday();
  const existing = data.debts.find((x) => x.id === id);
  const [d, setD] = useState(() => existing ?? blankDebt(today, defaultAccountId(data)));
  const [error, setError] = useState<string | null>(null);
  const linked = !!d.linkedAccountId;

  const save = () => {
    if (!d.name.trim()) return setError('Give the debt a name.');
    if (!d.paymentAmount) return setError('Enter the regular payment.');
    if (d.interestModel === 'amortizing' && d.apr == null) return setError('Enter the APR, or choose “Unknown”.');
    useApp.getState().upsert('debts', { ...d, name: d.name.trim(), apr: d.interestModel === 'amortizing' ? d.apr : d.interestModel === 'interest_free' ? 0 : null });
    haptic('success');
    router.back();
  };
  const del = async () => {
    if (!existing) return;
    if (await confirm('Delete debt?', 'Recorded payments are kept. Future payments leave the forecast.', 'Delete', true)) {
      useApp.getState().remove('debts', existing.id);
      router.back();
    }
  };
  return (
    <FormScreen title={existing ? 'Edit debt' : 'New debt'} onSave={save}>
      <TextField label="Name" value={d.name} onChangeText={(name) => { setD({ ...d, name }); setError(null); }} placeholder="Car loan" error={error} />
      <SelectField label="Type" value={d.type} options={(Object.keys(DEBT_LABELS) as DebtType[]).map((k) => ({ key: k, label: DEBT_LABELS[k] }))} onChange={(type) => setD({ ...d, type })} />
      {d.type === 'credit_card' ? <SelectField label="Card account" hint="The balance is read from this account, so it is never counted twice." value={d.linkedAccountId ?? null} placeholder="Not linked" options={[{ key: '', label: 'Not linked' }, ...accountOptions(data, (a) => a.type === 'credit_card')]} onChange={(v) => setD({ ...d, linkedAccountId: v || null })} /> : null}
      {!linked ? (
        <>
          <MoneyField label="Amount owed" value={d.principal || null} onChange={(v) => setD({ ...d, principal: v ?? 0 })} />
          <DateField label="As of" hint="The date of the statement or check. Payments after it reduce the balance." value={d.balanceAsOf} onChange={(v) => v && setD({ ...d, balanceAsOf: v })} maximumDate={today} />
        </>
      ) : null}
      <SegmentField label="Interest" value={d.interestModel} options={[{ key: 'amortizing' as InterestModel, label: 'Has APR' }, { key: 'interest_free' as InterestModel, label: 'Interest-free' }, { key: 'unknown' as InterestModel, label: 'Unknown' }]} onChange={(interestModel) => setD({ ...d, interestModel })} />
      {d.interestModel === 'amortizing' ? <NumberField label="APR" suffix="%" decimals={2} value={d.apr ?? null} onChange={(apr) => setD({ ...d, apr })} /> : null}
      {d.interestModel === 'unknown' ? <Note style={{ marginBottom: space.lg }}>No interest will be calculated. The forecast uses your stated payments, and payoff dates are estimates.</Note> : null}
      <MoneyField label="Regular payment" value={d.paymentAmount || null} onChange={(v) => setD({ ...d, paymentAmount: v ?? 0 })} />
      <ScheduleFields value={d.schedule} onChange={(schedule) => setD({ ...d, schedule })} dateLabel="Next payment" allowOnce={false} />
      <SelectField label="Paid from" value={d.paymentAccountId} options={paymentAccountOptions(data).filter((o) => o.key !== d.linkedAccountId)} onChange={(paymentAccountId) => setD({ ...d, paymentAccountId })} />
      <Disclosure title="More details">
        <NumberField label="Payments remaining" hint="If your lender states it." value={d.remainingPayments ?? null} onChange={(remainingPayments) => setD({ ...d, remainingPayments })} />
        <MoneyField label="Original amount" value={d.originalAmount ?? null} onChange={(originalAmount) => setD({ ...d, originalAmount })} />
        {d.type === 'credit_card' && !linked ? <MoneyField label="Credit limit" value={d.creditLimit ?? null} onChange={(creditLimit) => setD({ ...d, creditLimit })} /> : null}
        <TextField label="Notes" value={d.notes ?? ''} onChangeText={(notes) => setD({ ...d, notes })} multiline />
      </Disclosure>
      {existing ? <Button title="Delete debt" variant="destructive" icon="trash-2" onPress={del} style={{ marginTop: space.lg }} /> : null}
    </FormScreen>
  );
}
