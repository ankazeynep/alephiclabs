import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Button, Card, Divider, IconButton, ListRow, Note, ProgressBar, Txt } from '../../ui/core';
import { MoneyField, SelectField, TextField, ScheduleFields, SegmentField } from '../../ui/fields';
import { colors, space } from '../../theme/tokens';
import { useApp, useData } from '../../state/store';
import { useFormat, useToday } from '../../state/derived';
import { blankAccount, blankIncome, blankObligation, defaultAccountId, liquidAccountOptions } from '../../state/factories';
import { CURRENCIES, NUMBER_FORMATS } from '../../domain/money';
import { DATE_FORMATS } from '../../domain/dates';
import { ACCOUNT_TYPE_LABELS } from '../../domain/defaults';
import { describeSchedule } from '../../domain/schedule';
import type { AccountType, Certainty, IncomeSource, RecurringObligation } from '../../domain/types';
import { haptic } from '../../lib/haptics';

const STEPS = ['Region', 'Accounts', 'Income', 'Bills', 'Spending', 'Ready'];

const BILL_PRESETS: { name: string; categoryId: string; kind: RecurringObligation['kind']; essential: boolean; variable?: boolean }[] = [
  { name: 'Rent or mortgage', categoryId: 'housing', kind: 'bill', essential: true },
  { name: 'Electricity', categoryId: 'utilities', kind: 'bill', essential: true, variable: true },
  { name: 'Phone', categoryId: 'utilities', kind: 'bill', essential: true },
  { name: 'Internet', categoryId: 'utilities', kind: 'bill', essential: true },
  { name: 'Insurance', categoryId: 'insurance', kind: 'bill', essential: true },
  { name: 'Streaming', categoryId: 'subscriptions', kind: 'subscription', essential: false },
];

export default function Setup() {
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const app = useApp.getState();
  const [step, setStep] = useState(0);

  // Account draft
  const [accType, setAccType] = useState<AccountType>('checking');
  const [accName, setAccName] = useState('');
  const [accBalance, setAccBalance] = useState<number | null>(null);
  // Income draft
  const [inc, setInc] = useState<IncomeSource>(() => blankIncome(today, ''));
  // Bill draft
  const [bill, setBill] = useState<RecurringObligation>(() => blankObligation(today, ''));

  const next = () => {
    haptic('selection');
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const addAccount = () => {
    const a = blankAccount(today, accType, data.prefs.currency);
    a.name = accName.trim() || ACCOUNT_TYPE_LABELS[accType];
    a.openingBalance = accType === 'credit_card' ? -Math.abs(accBalance ?? 0) : accBalance ?? 0;
    app.upsert('accounts', a);
    setAccName('');
    setAccBalance(null);
    haptic('success');
  };

  const addIncome = () => {
    const accountId = inc.accountId || defaultAccountId(useApp.getState().data!);
    app.upsert('incomes', { ...inc, name: inc.name.trim() || 'Income', accountId });
    setInc(blankIncome(today, accountId));
    haptic('success');
  };

  const addBill = () => {
    const accountId = bill.accountId || defaultAccountId(useApp.getState().data!);
    app.upsert('obligations', { ...bill, name: bill.name.trim() || 'Bill', accountId });
    setBill(blankObligation(today, accountId));
    haptic('success');
  };

  const finish = () => {
    app.setPrefs({ setupComplete: true, onboarded: true, trackingStart: today });
    haptic('success');
    router.replace('/(tabs)');
  };

  const footer = (
    <View style={{ flexDirection: 'row', gap: space.md }}>
      {step > 0 ? <Button title="Back" variant="secondary" onPress={() => setStep(step - 1)} style={{ flex: 1 }} /> : null}
      {step < STEPS.length - 1 ? <Button title={step === 0 ? 'Continue' : 'Next'} onPress={next} style={{ flex: 2 }} icon="arrow-right" /> : <Button title="Open my dashboard" onPress={finish} style={{ flex: 2 }} icon="check" />}
    </View>
  );

  return (
    <Screen eyebrow={`Step ${step + 1} of ${STEPS.length} · ${STEPS[step]}`} title={TITLES[step]} subtitle={SUBTITLES[step]} footer={footer} right={step < STEPS.length - 1 ? <Button title="Skip setup" variant="ghost" small onPress={finish} /> : null}>
      <ProgressBar value={(step + 1) / STEPS.length} label="Setup progress" />
      <View style={{ height: space.xl }} />

      {step === 0 ? (
        <View>
          <SelectField label="Currency" hint="Amounts are stored in this currency. Changing it later does not convert anything." value={data.prefs.currency} options={CURRENCIES.map((c) => ({ key: c.code, label: `${c.code} · ${c.name}` }))} onChange={(v) => app.setPrefs({ currency: v })} />
          <SelectField label="Number format" value={data.prefs.numberFormat} options={NUMBER_FORMATS} onChange={(v) => app.setPrefs({ numberFormat: v })} />
          <SelectField label="Date format" value={data.prefs.dateFormat} options={DATE_FORMATS} onChange={(v) => app.setPrefs({ dateFormat: v })} />
          <Note>You can change all of this later in Settings.</Note>
        </View>
      ) : null}

      {step === 1 ? (
        <View>
          {data.accounts.length ? (
            <Card padded={false} style={{ marginBottom: space.xl, paddingHorizontal: space.lg }}>
              {data.accounts.map((a, i) => (
                <View key={a.id}>
                  {i ? <Divider /> : null}
                  <ListRow title={a.name} subtitle={ACCOUNT_TYPE_LABELS[a.type]} value={fmt.money(a.openingBalance, { always: true })} right={<IconButton name="trash-2" label={`Remove ${a.name}`} color={colors.muted} size={16} onPress={() => app.remove('accounts', a.id)} />} />
                </View>
              ))}
            </Card>
          ) : null}
          <SegmentField label="Type" value={accType} options={(['checking', 'savings', 'cash', 'credit_card'] as AccountType[]).map((k) => ({ key: k, label: k === 'credit_card' ? 'Card' : ACCOUNT_TYPE_LABELS[k] }))} onChange={setAccType} />
          <TextField label="Name" placeholder={ACCOUNT_TYPE_LABELS[accType]} value={accName} onChangeText={setAccName} />
          <MoneyField label={accType === 'credit_card' ? 'Amount owed today' : 'Balance today'} value={accBalance} onChange={setAccBalance} />
          <Button title="Add account" icon="plus" variant="secondary" onPress={addAccount} />
          <Note style={{ marginTop: space.lg }}>Balances are entered by you. Foresight does not connect to banks.</Note>
        </View>
      ) : null}

      {step === 2 ? (
        <View>
          {data.incomes.map((i) => (
            <ListRow key={i.id} icon="arrow-down-left" iconColor={colors.positive} title={i.name} subtitle={describeSchedule(i.schedule)} value={fmt.money(i.amount, { always: true })} right={<IconButton name="trash-2" label={`Remove ${i.name}`} color={colors.muted} size={16} onPress={() => app.remove('incomes', i.id)} />} />
          ))}
          {!data.accounts.length ? <Note tone="warning">Add an account first so income has somewhere to land.</Note> : null}
          <TextField label="Name" placeholder="Salary" value={inc.name} onChangeText={(name) => setInc({ ...inc, name })} />
          <MoneyField label="Amount you receive (after tax)" value={inc.amount || null} onChange={(v) => setInc({ ...inc, amount: v ?? 0 })} />
          <ScheduleFields value={inc.schedule} onChange={(schedule) => setInc({ ...inc, schedule })} dateLabel="Next payday" showEnd={false} />
          <SegmentField label="How certain is it?" value={inc.certainty} options={[{ key: 'confirmed' as Certainty, label: 'Confirmed' }, { key: 'expected' as Certainty, label: 'Expected' }, { key: 'uncertain' as Certainty, label: 'Uncertain' }]} onChange={(certainty) => setInc({ ...inc, certainty })} />
          {data.accounts.length > 1 ? <SelectField label="Paid into" value={inc.accountId || defaultAccountId(data)} options={liquidAccountOptions(data)} onChange={(accountId) => setInc({ ...inc, accountId })} /> : null}
          <Button title="Add income" icon="plus" variant="secondary" onPress={addIncome} disabled={!data.accounts.length || !inc.amount} />
        </View>
      ) : null}

      {step === 3 ? (
        <View>
          {data.obligations.map((o) => (
            <ListRow key={o.id} icon="file-text" title={o.name} subtitle={describeSchedule(o.schedule)} value={fmt.money(o.amount, { always: true })} right={<IconButton name="trash-2" label={`Remove ${o.name}`} color={colors.muted} size={16} onPress={() => app.remove('obligations', o.id)} />} />
          ))}
          <Txt v="smallMedium" c={colors.text2} style={{ marginBottom: space.sm, marginTop: space.sm }}>
            Quick start
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.lg }}>
            {BILL_PRESETS.map((p) => (
              <Button key={p.name} title={p.name} small variant={bill.name === p.name ? 'accent2' : 'secondary'} onPress={() => setBill({ ...bill, name: p.name, categoryId: p.categoryId, kind: p.kind, essential: p.essential, variable: !!p.variable })} />
            ))}
          </View>
          <TextField label="Name" value={bill.name} onChangeText={(name) => setBill({ ...bill, name })} placeholder="Bill name" />
          <MoneyField label={bill.variable ? 'Typical amount (estimate)' : 'Amount'} value={bill.amount || null} onChange={(v) => setBill({ ...bill, amount: v ?? 0 })} />
          <ScheduleFields value={bill.schedule} onChange={(schedule) => setBill({ ...bill, schedule })} dateLabel="Next due date" showEnd={false} />
          <Button title="Add bill" icon="plus" variant="secondary" onPress={addBill} disabled={!data.accounts.length || !bill.amount} />
          <Note style={{ marginTop: space.lg }}>Add debts, subscriptions and goals later from the Plan tab.</Note>
        </View>
      ) : null}

      {step === 4 ? (
        <View>
          <MoneyField label="Everyday essentials per month" hint="Groceries, fuel, transport and similar spending that is not a scheduled bill." value={data.prefs.everydayEssential || null} onChange={(v) => app.setPrefs({ everydayEssential: v ?? 0 })} />
          <MoneyField label="Everyday extras per month" hint="Dining out, shopping and entertainment." value={data.prefs.everydayDiscretionary || null} onChange={(v) => app.setPrefs({ everydayDiscretionary: v ?? 0 })} />
          <MoneyField label="Minimum cash reserve" hint="The lowest balance you want to keep at all times. Forecasts and the simulator warn before you dip below it." value={data.prefs.minReserve || null} onChange={(v) => app.setPrefs({ minReserve: v ?? 0 })} />
          <Note>These estimates make the forecast realistic. Recorded transactions are tracked separately, and you can adjust the estimates in Settings.</Note>
        </View>
      ) : null}

      {step === 5 ? (
        <View>
          <Card>
            <ListRow icon="briefcase" title="Accounts" value={String(data.accounts.length)} />
            <Divider />
            <ListRow icon="arrow-down-left" title="Income sources" value={String(data.incomes.length)} />
            <Divider />
            <ListRow icon="file-text" title="Bills and subscriptions" value={String(data.obligations.length)} />
            <Divider />
            <ListRow icon="shield" title="Minimum reserve" value={fmt.money(data.prefs.minReserve, { always: true })} />
          </Card>
          {!data.accounts.length || !data.incomes.length ? (
            <Note tone="warning" style={{ marginTop: space.lg }}>
              With {!data.accounts.length ? 'no accounts' : 'no income'} recorded the forecast and simulator will report insufficient data until you add more.
            </Note>
          ) : (
            <Note tone="positive" style={{ marginTop: space.lg }}>
              Your forecast is ready. Tracking starts today; bills dated before {fmt.date(today)} are not treated as overdue.
            </Note>
          )}
        </View>
      ) : null}
    </Screen>
  );
}

const TITLES = ['Set up your plan', 'Your accounts', 'Your income', 'Regular bills', 'Spending and safety', 'You are set'];
const SUBTITLES = [
  'A few minutes now makes every forecast more accurate.',
  'Add the accounts you pay from and save into, with today’s balance.',
  'Add the money you receive regularly.',
  'Add rent, utilities and other bills that repeat.',
  'Estimate everyday spending and choose a safety reserve.',
  'Everything can be edited later.',
];
