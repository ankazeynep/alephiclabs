import React, { useEffect } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Button, Card, IconButton, Note, Txt } from '../../ui/core';
import { DateField, Disclosure, FormSection, MoneyField, NumberField, SegmentField, SelectField, TextField, ToggleRow } from '../../ui/fields';
import { colors, space } from '../../theme/tokens';
import { useData } from '../../state/store';
import { useFormat, useToday } from '../../state/derived';
import { useDraft } from '../../state/simDraft';
import { accountOptions, categoryOptions, defaultAccountId } from '../../state/factories';
import { buildPurchasePlan, defaultPurchaseInput, METHOD_LABELS } from '../../domain/purchase';
import { isLiquidAccount } from '../../domain/balances';
import type { PaymentMethod, PurchaseInput } from '../../domain/types';
import { addMonths } from '../../domain/dates';

const METHOD_HINTS: Record<PaymentMethod, string> = {
  upfront: 'Paid in full on the purchase date.',
  installments: 'Split into equal payments with no interest (for example a 0% plan).',
  financed: 'A loan or card plan that charges interest. Enter the APR or the total financing cost.',
  partial: 'A down payment now, the rest in payments (with interest if an APR applies).',
  recurring: 'A monthly cost such as a subscription or lease.',
  custom: 'Enter each payment date and amount yourself.',
};

export default function SimulatorInput() {
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const input = useDraft((s) => s.input);
  const simId = useDraft((s) => s.simulationId);
  const patch = useDraft((s) => s.patch);

  useEffect(() => {
    if (!useDraft.getState().input) useDraft.getState().set(defaultPurchaseInput(today, defaultAccountId(data)));
  }, [data, today]);
  if (!input) return null;

  const plan = buildPurchasePlan(input);
  const m = input.method;
  const usesInstallments = m === 'installments' || m === 'financed' || m === 'partial';
  const interest = m === 'financed' || m === 'partial';
  const aprUnknown = interest && input.apr == null;
  const set = (p: Partial<PurchaseInput>) => patch(p);
  const installments = plan.payments.filter((p) => p.kind === 'installment');

  return (
    <Screen
      back
      eyebrow={simId ? 'Edit simulation' : 'New simulation'}
      title="What do you want to buy?"
      footer={<Button title="See if I can afford it" icon="zap" onPress={() => router.push('/simulator/result')} />}
    >
      <TextField label="What is it?" placeholder="New laptop" value={input.name} onChangeText={(name) => set({ name })} autoFocus={!input.name} />
      <MoneyField label="Price" large value={input.price} onChange={(price) => set({ price, scheduleOverrides: null })} />
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <DateField style={{ flex: 1 }} label="When" value={input.date} onChange={(d) => d && set({ date: d, firstPaymentDate: null })} minimumDate={today} />
        <SelectField style={{ flex: 1 }} label="Category" value={input.categoryId ?? 'shopping'} options={categoryOptions(data)} onChange={(categoryId) => set({ categoryId })} />
      </View>
      <SelectField label="Pay from" value={input.accountId ?? null} placeholder="Choose an account" options={accountOptions(data, (a) => isLiquidAccount(a) || a.type === 'credit_card')} onChange={(accountId) => set({ accountId })} hint="Credit-card purchases count against your cash on the day you buy, so they are never treated as free money." />

      <FormSection title="How will you pay?">
        <SelectField value={m} options={(Object.keys(METHOD_LABELS) as PaymentMethod[]).map((k) => ({ key: k, label: METHOD_LABELS[k], description: METHOD_HINTS[k] }))} onChange={(method) => set({ method, scheduleOverrides: null, upfront: method === 'partial' ? input.upfront ?? null : method === 'upfront' ? null : input.upfront })} />
        <Txt v="small" c={colors.text2} style={{ marginTop: -space.sm, marginBottom: space.lg }}>
          {METHOD_HINTS[m]}
        </Txt>

        {usesInstallments ? (
          <>
            {m !== 'installments' || (input.upfront ?? 0) > 0 ? <MoneyField label="Down payment" value={input.upfront ?? null} onChange={(upfront) => set({ upfront, scheduleOverrides: null })} hint="Paid on the purchase date." /> : null}
            <View style={{ flexDirection: 'row', gap: space.md }}>
              <NumberField style={{ flex: 1 }} label="Number of payments" value={input.installmentCount ?? null} onChange={(n) => set({ installmentCount: n, scheduleOverrides: null })} />
              <SelectField style={{ flex: 1 }} label="Every" value={input.installmentFrequency ?? 'monthly'} options={[{ key: 'weekly', label: 'Week' }, { key: 'biweekly', label: '2 weeks' }, { key: 'monthly', label: 'Month' }]} onChange={(installmentFrequency) => set({ installmentFrequency, scheduleOverrides: null })} />
            </View>
            <DateField label="First payment" optional hint={input.firstPaymentDate ? undefined : m === 'installments' && !(input.upfront ?? 0) ? 'Default: on the purchase date' : `Default: one month after purchase (${fmt.short(addMonths(input.date, 1))})`} value={input.firstPaymentDate ?? null} onChange={(firstPaymentDate) => set({ firstPaymentDate, scheduleOverrides: null })} minimumDate={input.date} />
            {m === 'installments' ? <ToggleRow label="Add a down payment" value={(input.upfront ?? 0) > 0 || input.upfront === 0} onChange={(v) => set({ upfront: v ? 0 : null, scheduleOverrides: null })} /> : null}
          </>
        ) : null}

        {interest ? (
          <Card style={{ marginBottom: space.lg }}>
            <ToggleRow label="I know the interest rate (APR)" value={!aprUnknown} onChange={(v) => set({ apr: v ? input.apr ?? 0 : null, scheduleOverrides: null })} />
            {!aprUnknown ? (
              <NumberField label="APR" suffix="%" decimals={2} value={input.apr ?? null} onChange={(apr) => set({ apr: apr == null ? 0 : apr, scheduleOverrides: null })} hint="Annual percentage rate from your agreement. Enter 0 only if the lender confirms there is no interest." />
            ) : (
              <>
                <MoneyField label="Total financing cost" value={input.financingCostOverride ?? null} onChange={(financingCostOverride) => set({ financingCostOverride, scheduleOverrides: null })} hint="Total interest and charges the lender quotes. Leave empty if you do not know: the simulator will not assume financing is free." />
                {input.financingCostOverride == null ? <Note tone="warning">Without an APR or total cost the simulator cannot assess this plan. It never assumes financing is interest-free.</Note> : null}
              </>
            )}
            <MoneyField label="Upfront fees" value={input.fees ?? null} onChange={(fees) => set({ fees })} hint="Origination or arrangement fees paid on the purchase date." style={{ marginBottom: 0, marginTop: space.md }} />
          </Card>
        ) : null}

        {m === 'recurring' ? <NumberField label="For how many months?" value={input.recurringMonths ?? null} onChange={(recurringMonths) => set({ recurringMonths })} hint="Leave empty for an open-ended commitment; it is evaluated through the whole forecast." /> : null}

        {m === 'custom' ? (
          <Card style={{ marginBottom: space.lg }}>
            {(input.customSchedule ?? []).map((p, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-end' }}>
                <DateField style={{ flex: 1.2 }} label={`Payment ${i + 1}`} value={p.date} onChange={(d) => d && set({ customSchedule: (input.customSchedule ?? []).map((x, j) => (j === i ? { ...x, date: d } : x)) })} />
                <MoneyField style={{ flex: 1 }} label="Amount" value={p.amount || null} onChange={(v) => set({ customSchedule: (input.customSchedule ?? []).map((x, j) => (j === i ? { ...x, amount: v ?? 0 } : x)) })} />
                <IconButton name="trash-2" label={`Remove payment ${i + 1}`} color={colors.muted} onPress={() => set({ customSchedule: (input.customSchedule ?? []).filter((_, j) => j !== i) })} style={{ marginBottom: space.lg + 4 }} />
              </View>
            ))}
            <Button title="Add payment" icon="plus" variant="secondary" small onPress={() => {
              const list = input.customSchedule ?? [];
              const last = list[list.length - 1];
              set({ customSchedule: [...list, { date: last ? addMonths(last.date, 1) : input.date, amount: 0 }] });
            }} />
          </Card>
        ) : null}
      </FormSection>

      {usesInstallments && installments.length ? (
        <Disclosure title={`Payment schedule (${installments.length} payments)`}>
          <Card>
            {installments.slice(0, 36).map((p, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <Txt v="small" c={colors.text2} style={{ flex: 1 }}>
                  {fmt.date(p.date, { year: true })}
                </Txt>
                <MoneyField style={{ flex: 1, marginBottom: space.sm }} value={input.scheduleOverrides?.[i] ?? plan.generatedInstallments[i]} onChange={(v) => set({ scheduleOverrides: { ...(input.scheduleOverrides ?? {}), [i]: v ?? 0 } })} />
              </View>
            ))}
            {!plan.installmentsMatchTotal ? <Note tone="warning">{plan.warnings.find((w) => w.startsWith('Edited')) ?? 'Edited payments do not add up to the amount owed.'}</Note> : null}
            {input.scheduleOverrides ? <Button title="Reset to calculated amounts" small variant="ghost" onPress={() => set({ scheduleOverrides: null })} /> : null}
            <Txt v="caption" c={colors.muted} style={{ marginTop: space.sm }}>
              Calculated payments always add up exactly to the amount owed; any rounding cent goes on the first payments.
            </Txt>
          </Card>
        </Disclosure>
      ) : null}

      <Disclosure title="Additional costs">
        <MoneyField label="One-time extras" hint="Delivery, setup, taxes, accessories." value={input.extraCosts ?? null} onChange={(extraCosts) => set({ extraCosts })} />
        <MoneyField label="Ongoing ownership cost" hint="Insurance, maintenance or a subscription that comes with it." value={input.recurringCost?.amount ?? null} onChange={(v) => set({ recurringCost: v ? { amount: v, frequency: input.recurringCost?.frequency ?? 'monthly', months: input.recurringCost?.months ?? null } : null })} />
        {input.recurringCost ? (
          <SegmentField value={input.recurringCost.frequency} options={[{ key: 'weekly', label: 'Weekly' }, { key: 'monthly', label: 'Monthly' }, { key: 'annually', label: 'Yearly' }]} onChange={(frequency) => set({ recurringCost: { ...input.recurringCost!, frequency } })} />
        ) : null}
      </Disclosure>

      <TextField label="Notes" value={input.notes ?? ''} onChangeText={(notes) => set({ notes })} multiline placeholder="Optional" />

      {plan.missing.length && input.price ? (
        <Note tone="warning">
          Still needed: {plan.missing.join(', ')}.
        </Note>
      ) : null}
      {plan.valid ? (
        <Card style={{ marginTop: space.md }}>
          <Txt v="caption" c={colors.text2}>
            Total commitment
          </Txt>
          <Txt v="amountL">{fmt.money(plan.totalCommitment, { always: true })}</Txt>
          {plan.financingCost ? (
            <Txt v="small" c={colors.text2}>
              Includes {fmt.money(plan.financingCost, { always: true })} of financing cost
            </Txt>
          ) : null}
          {plan.periodicPayment ? (
            <Txt v="small" c={colors.text2}>
              {fmt.money(plan.periodicPayment, { always: true })} {plan.periodicLabel}, last payment {fmt.date(plan.lastPaymentDate, { year: true })}
            </Txt>
          ) : null}
        </Card>
      ) : null}
    </Screen>
  );
}
