import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { FormScreen } from '../ui/Screen';
import { Card, Divider, ListRow, Txt } from '../ui/core';
import { colors, space } from '../theme/tokens';
import { useDraft } from '../state/simDraft';
import { useData } from '../state/store';
import { useToday } from '../state/derived';
import { defaultPurchaseInput } from '../domain/purchase';
import { defaultAccountId } from '../state/factories';

/** One place to add anything. Each option replaces this sheet with the right form. */
export default function QuickAdd() {
  const data = useData();
  const today = useToday();
  const go = (path: any) => router.replace(path);
  const groups: { title: string; items: { icon: any; label: string; sub: string; onPress: () => void }[] }[] = [
    {
      title: 'Record',
      items: [
        { icon: 'arrow-up-right', label: 'Expense', sub: 'Something you paid for', onPress: () => go({ pathname: '/transactions/edit', params: { type: 'expense' } }) },
        { icon: 'arrow-down-left', label: 'Income', sub: 'Money you received', onPress: () => go({ pathname: '/transactions/edit', params: { type: 'income' } }) },
        { icon: 'shuffle', label: 'Transfer', sub: 'Between your own accounts', onPress: () => go({ pathname: '/transactions/edit', params: { type: 'transfer' } }) },
        { icon: 'refresh-cw', label: 'Update a balance', sub: 'Match an account to its real balance', onPress: () => go('/balance') },
      ],
    },
    {
      title: 'Plan',
      items: [
        { icon: 'zap', label: 'Simulate a purchase', sub: 'Check if you can afford it', onPress: () => { useDraft.getState().set(defaultPurchaseInput(today, defaultAccountId(data))); go('/simulator/new'); } },
        { icon: 'file-text', label: 'Recurring bill', sub: 'Rent, utilities, insurance', onPress: () => go({ pathname: '/recurring/edit', params: { kind: 'bill' } }) },
        { icon: 'repeat', label: 'Subscription', sub: 'Streaming, software, memberships', onPress: () => go({ pathname: '/recurring/edit', params: { kind: 'subscription' } }) },
        { icon: 'briefcase', label: 'Income source', sub: 'Salary, freelance, rental', onPress: () => go('/income/edit') },
        { icon: 'credit-card', label: 'Debt', sub: 'Loan, card, buy now pay later', onPress: () => go('/debts/edit') },
        { icon: 'target', label: 'Savings goal', sub: 'Trip, deposit, emergency fund', onPress: () => go('/goals/edit') },
        { icon: 'layers', label: 'Account', sub: 'Bank, cash, card, investment', onPress: () => go('/accounts/edit') },
        { icon: 'home', label: 'Asset', sub: 'Property, vehicle, holdings', onPress: () => go('/assets/edit') },
      ],
    },
  ];
  return (
    <FormScreen title="Add">
      {groups.map((g) => (
        <View key={g.title} style={{ marginBottom: space.xl }}>
          <Txt v="label" c={colors.muted} style={{ marginBottom: space.sm }}>
            {g.title}
          </Txt>
          <Card padded={false} style={{ paddingHorizontal: space.lg }}>
            {g.items.map((it, i) => (
              <View key={it.label}>
                {i ? <Divider /> : null}
                <ListRow icon={it.icon} title={it.label} subtitle={it.sub} onPress={it.onPress} />
              </View>
            ))}
          </Card>
        </View>
      ))}
    </FormScreen>
  );
}
