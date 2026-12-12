import React, { useMemo, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { FormScreen } from '../../ui/Screen';
import { Note } from '../../ui/core';
import { DateField, Disclosure, MoneyField, SegmentField, SelectField, TextField } from '../../ui/fields';
import { space } from '../../theme/tokens';
import { useApp, useData } from '../../state/store';
import { useFormat, useToday } from '../../state/derived';
import { accountOptions, blankTransaction, categoryOptions, defaultAccountId, liquidAccountOptions, paymentAccountOptions } from '../../state/factories';
import { TXN_LABELS } from '../../state/labels';
import type { Transaction, TransactionType } from '../../domain/types';
import { upcomingItems } from '../../domain/planning';
import { addDays } from '../../domain/dates';
import { haptic } from '../../lib/haptics';

const MAIN: TransactionType[] = ['expense', 'income', 'transfer'];
const MORE: TransactionType[] = ['refund', 'debt_payment', 'savings_transfer', 'investment_contribution'];

export default function TransactionForm() {
  const params = useLocalSearchParams<{ id?: string; type?: TransactionType }>();
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const existing = data.transactions.find((t) => t.id === params.id);
  const [t, setT] = useState<Transaction>(() => existing ?? blankTransaction(today, defaultAccountId(data), params.type ?? 'expense'));
  const [match, setMatch] = useState<string>('none');
  const [error, setError] = useState<string | null>(null);
  const moves = t.type === 'transfer' || t.type === 'savings_transfer' || t.type === 'investment_contribution';
  const isDebt = t.type === 'debt_payment';

  // Scheduled bills or income this entry could settle (avoids counting it twice in the forecast).
  const candidates = useMemo(() => {
    if (existing?.link || !(t.type === 'expense' || t.type === 'income')) return [];
    return upcomingItems(data, today, 14, { includeIncome: true }).filter((u) => (t.type === 'income' ? u.sourceType === 'income' : u.sourceType === 'obligation'));
  }, [data, today, t.type, existing]);

  const save = () => {
    if (!t.amount || t.amount <= 0) return setError('Enter an amount greater than zero.');
    if (moves && (!t.toAccountId || t.toAccountId === t.accountId)) return setError('Choose two different accounts.');
    const status = t.date > today ? 'scheduled' : 'completed';
    const tx: Transaction = { ...t, status: existing?.status === 'scheduled' && t.date > today ? 'scheduled' : status, description: t.description.trim() || TXN_LABELS[t.type], categoryId: moves || isDebt ? (isDebt ? 'debt' : null) : t.categoryId };
    useApp.getState().upsert('transactions', tx);
    const item = candidates.find((c) => c.key === match);
    if (item) useApp.getState().markPaid(item, { transactionId: tx.id });
    haptic('success');
    router.back();
  };

  const typeOptions = MAIN.map((k) => ({ key: k, label: TXN_LABELS[k] }));
  return (
    <FormScreen title={existing ? 'Edit transaction' : 'New transaction'} onSave={save}>
      {t.type !== 'adjustment' ? (
        <>
          <SegmentField value={MAIN.includes(t.type) ? t.type : ('more' as any)} options={[...typeOptions, { key: 'more' as any, label: 'More' }]} onChange={(k) => setT({ ...t, type: k === ('more' as any) ? 'refund' : k, categoryId: k === 'income' ? 'income' : t.categoryId === 'income' ? 'groceries' : t.categoryId })} />
          {!MAIN.includes(t.type) ? <SelectField label="Type" value={t.type} options={MORE.map((k) => ({ key: k, label: TXN_LABELS[k] }))} onChange={(type) => setT({ ...t, type })} /> : null}
        </>
      ) : (
        <Note style={{ marginBottom: space.lg }}>Balance adjustments correct an account to its real balance. They are not income or spending.</Note>
      )}
      <MoneyField label="Amount" large value={t.amount ? Math.abs(t.amount) : null} onChange={(v) => { setT({ ...t, amount: t.type === 'adjustment' && t.amount < 0 ? -(v ?? 0) : v ?? 0 }); setError(null); }} error={error} autoFocus={!existing} />
      <TextField label="Description" value={t.description} onChangeText={(description) => setT({ ...t, description })} placeholder={t.type === 'income' ? 'Paycheck' : 'Groceries'} />
      <DateField label="Date" value={t.date} onChange={(date) => date && setT({ ...t, date })} hint={t.date > today ? 'A future date makes this a scheduled payment that the forecast includes.' : undefined} />
      <SelectField label={moves ? 'From account' : isDebt ? 'Paid from' : t.type === 'income' || t.type === 'refund' ? 'Into account' : 'Account'} value={t.accountId} options={t.type === 'income' ? liquidAccountOptions(data) : moves ? accountOptions(data) : paymentAccountOptions(data)} onChange={(accountId) => setT({ ...t, accountId })} />
      {moves || isDebt ? <SelectField label={isDebt ? 'Card being paid (optional)' : 'To account'} value={t.toAccountId ?? null} placeholder={isDebt ? 'Loan payment (no account)' : 'Choose an account'} options={isDebt ? accountOptions(data, (a) => a.type === 'credit_card') : accountOptions(data, (a) => a.id !== t.accountId)} onChange={(toAccountId) => setT({ ...t, toAccountId })} /> : null}
      {isDebt ? <SelectField label="Debt" value={t.debtId ?? null} placeholder="Optional" options={data.debts.map((d) => ({ key: d.id, label: d.name }))} onChange={(debtId) => setT({ ...t, debtId })} hint="To reduce a loan balance automatically, use Mark as paid on the debt instead." /> : null}
      {!moves && !isDebt && t.type !== 'adjustment' ? <SelectField label="Category" value={t.categoryId ?? null} options={categoryOptions(data, { includeIncome: t.type === 'income' })} onChange={(categoryId) => setT({ ...t, categoryId })} /> : null}
      {candidates.length ? (
        <SelectField
          label="Settles a scheduled item?"
          hint="Matching it removes the scheduled amount from the forecast so it is not counted twice."
          value={match}
          options={[{ key: 'none', label: 'No, this is separate' }, ...candidates.map((c) => ({ key: c.key, label: c.label, description: `${fmt.money(c.amount, { always: true })} · ${c.overdue ? 'overdue since ' : 'due '}${fmt.short(c.occurrence)}` }))]}
          onChange={setMatch}
        />
      ) : null}
      <Disclosure title="Notes and tags" initiallyOpen={!!(t.notes || t.tags.length)}>
        <TextField label="Notes" value={t.notes ?? ''} onChangeText={(notes) => setT({ ...t, notes })} multiline />
        <TextField label="Tags" hint="Separate with commas" value={t.tags.join(', ')} onChangeText={(s) => setT({ ...t, tags: s.split(',').map((x) => x.trim()).filter(Boolean) })} />
      </Disclosure>
      {t.date < addDays(today, -365) ? <Note tone="warning">This date is more than a year ago.</Note> : null}
    </FormScreen>
  );
}
