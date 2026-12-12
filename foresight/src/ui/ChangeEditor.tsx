import React, { useState } from 'react';
import { View } from 'react-native';
import { Button, Chip, Txt } from './core';
import { DateField, MoneyField, NumberField, ScheduleFields, SegmentField, SelectField, TextField, ToggleRow } from './fields';
import { Sheet } from './Sheet';
import { colors, space } from '../theme/tokens';
import type { Certainty, FinanceData, ScenarioChange } from '../domain/types';
import { newId } from '../domain/ids';
import { addMonths, ISODate } from '../domain/dates';
import { debtBalance, accountBalances } from '../domain/balances';

export const CHANGE_KINDS: { kind: ScenarioChange['kind']; label: string }[] = [
  { kind: 'income_change', label: 'Change existing income' },
  { kind: 'new_income', label: 'Add new income' },
  { kind: 'one_time_income', label: 'One-time income' },
  { kind: 'expense_change', label: 'Change an expense' },
  { kind: 'new_expense', label: 'Add a recurring cost' },
  { kind: 'one_time_expense', label: 'One-time expense' },
  { kind: 'cancel_obligations', label: 'Cancel bills or subscriptions' },
  { kind: 'debt_extra', label: 'Extra debt payment' },
  { kind: 'new_debt', label: 'Take on new debt' },
  { kind: 'savings_change', label: 'Change savings contributions' },
  { kind: 'discretionary_cut', label: 'Cut discretionary spending' },
  { kind: 'expense_stress', label: 'Stress test: all costs rise' },
];

export function blankChange(kind: ScenarioChange['kind'], data: FinanceData, today: ISODate): ScenarioChange {
  const id = newId('chg_');
  switch (kind) {
    case 'income_change':
      return { id, kind, target: 'primary', mode: 'percent', percent: -10, start: today, end: null };
    case 'new_income':
      return { id, kind, name: 'New income', amount: 0, schedule: { frequency: 'monthly', start: addMonths(today, 1) }, certainty: 'expected' };
    case 'one_time_income':
      return { id, kind, name: 'One-time income', amount: 0, date: addMonths(today, 1), certainty: 'expected' };
    case 'expense_change':
      return { id, kind, target: 'housing', delta: 0, percent: null, start: addMonths(today, 1) };
    case 'new_expense':
      return { id, kind, name: 'New cost', amount: 0, schedule: { frequency: 'monthly', start: addMonths(today, 1) }, essential: true };
    case 'one_time_expense':
      return { id, kind, name: 'One-time expense', amount: 0, date: addMonths(today, 1) };
    case 'cancel_obligations':
      return { id, kind, ids: [], start: today };
    case 'debt_extra':
      return { id, kind, debtId: data.debts[0]?.id ?? '', amount: 0, date: addMonths(today, 1) };
    case 'new_debt':
      return { id, kind, name: 'New loan', proceeds: 0, payment: 0, count: 12, start: today, frequency: 'monthly' };
    case 'savings_change':
      return { id, kind, goalId: 'all', amount: null, percent: 0, start: today };
    case 'discretionary_cut':
      return { id, kind, percent: 20, start: today };
    case 'expense_stress':
      return { id, kind, percent: 10, start: today };
    case 'purchase':
      return { id, kind, input: { name: 'Purchase', price: 0, date: today, method: 'upfront' } };
  }
}

/** Edits one scenario change. Every field maps directly to the change object. */
export function ChangeEditor({ change, data, onSave, onDelete, onClose }: { change: ScenarioChange | null; data: FinanceData; onSave: (c: ScenarioChange) => void; onDelete?: () => void; onClose: () => void }) {
  const [c, setC] = useState<ScenarioChange | null>(change);
  const [lastId, setLastId] = useState(change?.id);
  if (change && change.id !== lastId) {
    setLastId(change.id);
    setC(change);
  }
  if (!change || !c) return null;
  const set = (p: Partial<ScenarioChange>) => setC({ ...(c as any), ...p });
  const balances = accountBalances(data);
  const certOptions = [{ key: 'confirmed' as Certainty, label: 'Confirmed' }, { key: 'expected' as Certainty, label: 'Expected' }, { key: 'uncertain' as Certainty, label: 'Uncertain' }];

  let body: React.ReactNode = null;
  switch (c.kind) {
    case 'income_change':
      body = (
        <>
          <SelectField label="Income" value={c.target} options={[{ key: 'primary', label: 'Primary income' }, { key: 'all', label: 'All income' }, ...data.incomes.map((i) => ({ key: i.id, label: i.name }))]} onChange={(target) => set({ target })} />
          <SegmentField value={c.mode} options={[{ key: 'percent', label: 'Change by %' }, { key: 'stop', label: 'Stops' }]} onChange={(mode) => set({ mode })} />
          {c.mode === 'percent' ? <NumberField label="Change" suffix="%" hint="Negative for a cut, positive for a raise." value={c.percent ?? 0} onChange={(percent) => set({ percent: percent ?? 0 })} decimals={1} /> : null}
          <DateField label="From" value={c.start} onChange={(start) => start && set({ start })} />
          <DateField label="Until" optional hint="Leave empty if permanent." value={c.end ?? null} onChange={(end) => set({ end })} minimumDate={c.start} />
        </>
      );
      break;
    case 'new_income':
      body = (
        <>
          <TextField label="Name" value={c.name} onChangeText={(name) => set({ name })} />
          <MoneyField label="Amount" value={c.amount || null} onChange={(v) => set({ amount: v ?? 0 })} />
          <ScheduleFields value={c.schedule} onChange={(schedule) => set({ schedule })} dateLabel="First payment" />
          <SegmentField label="Certainty" value={c.certainty} options={certOptions} onChange={(certainty) => set({ certainty })} />
        </>
      );
      break;
    case 'one_time_income':
      body = (
        <>
          <TextField label="Name" value={c.name} onChangeText={(name) => set({ name })} />
          <MoneyField label="Amount" value={c.amount || null} onChange={(v) => set({ amount: v ?? 0 })} />
          <DateField label="Date" value={c.date} onChange={(date) => date && set({ date })} />
          <SegmentField label="Certainty" value={c.certainty} options={certOptions} onChange={(certainty) => set({ certainty })} />
        </>
      );
      break;
    case 'expense_change':
      body = (
        <>
          <SelectField label="Expense" value={c.target} options={[{ key: 'housing', label: 'All housing costs' }, ...data.obligations.map((o) => ({ key: o.id, label: o.name }))]} onChange={(target) => set({ target })} />
          <SegmentField value={c.percent != null ? 'percent' : 'amount'} options={[{ key: 'amount', label: 'By amount' }, { key: 'percent', label: 'By %' }]} onChange={(k) => set(k === 'percent' ? { percent: 10, delta: null } : { percent: null, delta: 0 })} />
          {c.percent != null ? <NumberField label="Change" suffix="%" value={c.percent} onChange={(percent) => set({ percent: percent ?? 0 })} decimals={1} /> : <MoneyField label="Change per payment" allowNegative hint="Negative to reduce." value={c.delta ?? null} onChange={(delta) => set({ delta: delta ?? 0 })} />}
          <DateField label="From" value={c.start} onChange={(start) => start && set({ start })} />
        </>
      );
      break;
    case 'new_expense':
      body = (
        <>
          <TextField label="Name" value={c.name} onChangeText={(name) => set({ name })} />
          <MoneyField label="Amount" value={c.amount || null} onChange={(v) => set({ amount: v ?? 0 })} />
          <ScheduleFields value={c.schedule} onChange={(schedule) => set({ schedule })} dateLabel="First payment" />
          <ToggleRow label="Essential" value={c.essential} onChange={(essential) => set({ essential })} />
        </>
      );
      break;
    case 'one_time_expense':
      body = (
        <>
          <TextField label="Name" value={c.name} onChangeText={(name) => set({ name })} />
          <MoneyField label="Amount" value={c.amount || null} onChange={(v) => set({ amount: v ?? 0 })} />
          <DateField label="Date" value={c.date} onChange={(date) => date && set({ date })} />
        </>
      );
      break;
    case 'cancel_obligations':
      body = (
        <>
          <Txt v="smallMedium" c={colors.text2} style={{ marginBottom: space.sm }}>
            Choose what to cancel
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.lg }}>
            {data.obligations.filter((o) => o.active).map((o) => (
              <Chip key={o.id} label={o.name} active={c.ids.includes(o.id)} onPress={() => set({ ids: c.ids.includes(o.id) ? c.ids.filter((x) => x !== o.id) : [...c.ids, o.id] })} />
            ))}
          </View>
          <DateField label="From" value={c.start} onChange={(start) => start && set({ start })} />
        </>
      );
      break;
    case 'debt_extra':
      body = (
        <>
          <SelectField label="Debt" value={c.debtId} options={data.debts.map((d) => ({ key: d.id, label: d.name, description: `Owed ${(debtBalance(d, data.accounts, balances) / 100).toFixed(2)}` }))} onChange={(debtId) => set({ debtId })} />
          <SegmentField value={c.amount === 'payoff' ? 'payoff' : 'amount'} options={[{ key: 'amount', label: 'Extra amount' }, { key: 'payoff', label: 'Pay off in full' }]} onChange={(k) => set({ amount: k === 'payoff' ? 'payoff' : 0 })} />
          {c.amount !== 'payoff' ? <MoneyField label="Extra payment" value={(c.amount as number) || null} onChange={(v) => set({ amount: v ?? 0 })} /> : null}
          <DateField label="Date" value={c.date} onChange={(date) => date && set({ date })} />
        </>
      );
      break;
    case 'new_debt':
      body = (
        <>
          <TextField label="Name" value={c.name} onChangeText={(name) => set({ name })} />
          <MoneyField label="Amount received" value={c.proceeds || null} onChange={(v) => set({ proceeds: v ?? 0 })} />
          <MoneyField label="Payment" hint="From your loan offer, including interest." value={c.payment || null} onChange={(v) => set({ payment: v ?? 0 })} />
          <View style={{ flexDirection: 'row', gap: space.md }}>
            <NumberField style={{ flex: 1 }} label="Payments" value={c.count} onChange={(n) => set({ count: Math.max(1, n ?? 1) })} />
            <SelectField style={{ flex: 1 }} label="Every" value={c.frequency} options={[{ key: 'weekly', label: 'Week' }, { key: 'biweekly', label: '2 weeks' }, { key: 'monthly', label: 'Month' }]} onChange={(frequency) => set({ frequency })} />
          </View>
          <DateField label="Received on" value={c.start} onChange={(start) => start && set({ start })} />
        </>
      );
      break;
    case 'savings_change':
      body = (
        <>
          <SelectField label="Goal" value={c.goalId} options={[{ key: 'all', label: 'All goals' }, ...data.goals.filter((g) => g.contribution).map((g) => ({ key: g.id, label: g.name }))]} onChange={(goalId) => set({ goalId })} />
          <SegmentField value={c.percent != null ? 'percent' : 'amount'} options={[{ key: 'percent', label: 'By %' }, { key: 'amount', label: 'New amount' }]} onChange={(k) => set(k === 'percent' ? { percent: 0, amount: null } : { percent: null, amount: 0 })} />
          {c.percent != null ? <NumberField label="Change" suffix="%" hint="−100 pauses contributions." value={c.percent} onChange={(percent) => set({ percent: percent ?? 0 })} /> : <MoneyField label="Contribution per period" value={c.amount ?? null} onChange={(amount) => set({ amount: amount ?? 0 })} />}
          <DateField label="From" value={c.start} onChange={(start) => start && set({ start })} />
        </>
      );
      break;
    case 'discretionary_cut':
    case 'expense_stress':
      body = (
        <>
          <NumberField label={c.kind === 'discretionary_cut' ? 'Cut discretionary spending by' : 'Increase all costs by'} suffix="%" value={c.percent} onChange={(percent) => set({ percent: Math.max(0, percent ?? 0) })} />
          <DateField label="From" value={c.start} onChange={(start) => start && set({ start })} />
        </>
      );
      break;
    case 'purchase':
      body = <Txt v="small" c={colors.text2}>This change comes from a saved simulation ({c.input.name}). Edit the simulation to change it.</Txt>;
      break;
  }

  return (
    <Sheet
      visible
      onClose={onClose}
      title={CHANGE_KINDS.find((k) => k.kind === c.kind)?.label ?? 'Purchase'}
      footer={
        <View style={{ gap: space.sm }}>
          <Button title="Apply change" icon="check" onPress={() => onSave(c)} />
          {onDelete ? <Button title="Remove change" variant="ghost" onPress={onDelete} /> : null}
        </View>
      }
    >
      {body}
    </Sheet>
  );
}
