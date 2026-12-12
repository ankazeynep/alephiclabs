import React, { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { FormScreen } from '../../ui/Screen';
import { Button, Note, Txt } from '../../ui/core';
import { FormSection, MoneyField } from '../../ui/fields';
import { colors, space } from '../../theme/tokens';
import { useApp, useData } from '../../state/store';
import { useFormat } from '../../state/derived';
import { blankBudget } from '../../state/factories';
import { budgetFor, periodActuals, recentPeriods } from '../../domain/planning';
import { useToday } from '../../state/derived';
import { newId, nowStamp } from '../../domain/ids';
import { confirm } from '../../lib/confirm';
import { haptic } from '../../lib/haptics';
import type { BudgetPlan } from '../../domain/types';

export default function BudgetForm() {
  const { period } = useLocalSearchParams<{ period: string }>();
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const { plan, inherited } = budgetFor(data.budgets, period);
  const [b, setB] = useState<BudgetPlan>(() => (plan ? (inherited ? { ...plan, id: newId('bud_'), period, createdAt: nowStamp() } : plan) : blankBudget(period)));
  const past = recentPeriods(today, 3, data.prefs.monthStartDay, false).map((p) => periodActuals(data, p));
  const avg = (fn: (a: (typeof past)[number]) => number) => (past.length ? Math.round(past.reduce((s, a) => s + fn(a), 0) / past.length) : 0);
  const catSum = Object.values(b.categories).reduce((s, v) => s + (v || 0), 0);

  const save = () => {
    const categories = Object.fromEntries(Object.entries(b.categories).filter(([, v]) => v && v > 0));
    useApp.getState().upsert('budgets', { ...b, categories });
    haptic('success');
    router.back();
  };
  const del = async () => {
    if (await confirm('Remove this budget?', 'Months that inherited it will use an earlier budget, if any.', 'Remove', true)) {
      useApp.getState().remove('budgets', b.id);
      router.back();
    }
  };

  return (
    <FormScreen title={`Budget from ${fmt.month(period)}`} onSave={save}>
      <Note style={{ marginBottom: space.lg }}>Applies to {fmt.month(period, true)} and later months until you set a different budget.</Note>
      <FormSection title="Totals">
        <MoneyField label="Overall spending limit" hint={past.length ? `Recent average: ${fmt.money(avg((a) => a.spending), { always: true, cents: false })}` : undefined} value={b.overall ?? null} onChange={(overall) => setB({ ...b, overall })} />
        <MoneyField label="Essential" hint={past.length ? `Recent average: ${fmt.money(avg((a) => a.essential), { always: true, cents: false })}` : undefined} value={b.essential ?? null} onChange={(essential) => setB({ ...b, essential })} />
        <MoneyField label="Discretionary" hint={past.length ? `Recent average: ${fmt.money(avg((a) => a.discretionary), { always: true, cents: false })}` : undefined} value={b.discretionary ?? null} onChange={(discretionary) => setB({ ...b, discretionary })} />
      </FormSection>
      <FormSection title="Categories">
        {data.categories.filter((c) => c.id !== 'income' && c.id !== 'debt').map((c) => (
          <MoneyField key={c.id} label={c.name} hint={past.length ? `Average ${fmt.money(avg((a) => a.byCategory[c.id] ?? 0), { always: true, cents: false })}` : undefined} value={b.categories[c.id] ?? null} onChange={(v) => setB({ ...b, categories: { ...b.categories, [c.id]: v ?? 0 } })} />
        ))}
        {b.overall && catSum > b.overall ? (
          <Txt v="small" c={colors.warning}>
            Category limits add up to {fmt.money(catSum, { always: true })}, more than the overall limit.
          </Txt>
        ) : null}
      </FormSection>
      {plan && !inherited ? <Button title="Remove budget" variant="destructive" icon="trash-2" onPress={del} /> : null}
    </FormScreen>
  );
}
