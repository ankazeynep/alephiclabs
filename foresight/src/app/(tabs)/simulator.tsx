import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Badge, Button, Card, Divider, EmptyState, Glass, Icon, ListRow, Section, Txt } from '../../ui/core';
import { VerdictBadge, VERDICT_STYLE, WorkspaceBadge } from '../../ui/finance';
import { colors, gradients, space } from '../../theme/tokens';
import { useData } from '../../state/store';
import { useFormat, usePosition, useToday } from '../../state/derived';
import { useDraft } from '../../state/simDraft';
import { defaultPurchaseInput, METHOD_LABELS, VERDICT_LABELS, VERDICT_ORDER, VERDICT_RULES } from '../../domain/purchase';
import { defaultAccountId } from '../../state/factories';
import type { PurchaseSimulation } from '../../domain/types';
import { simulationVerdict } from '../../state/simulations';

export default function Simulator() {
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const pos = usePosition();
  const sims = data.simulations.slice().sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));

  const startNew = () => {
    useDraft.getState().set(defaultPurchaseInput(today, defaultAccountId(data)));
    router.push('/simulator/new');
  };
  const open = (s: PurchaseSimulation) => {
    useDraft.getState().set({ ...s.input, date: s.input.date < today && !s.committedAt ? today : s.input.date }, s.id);
    router.push('/simulator/result');
  };

  return (
    <Screen tab eyebrow="Purchase simulator" title="Can I afford it?" right={<WorkspaceBadge />}>
      <Glass gradient={gradients.simulator} onPress={startNew} accessibilityLabel="Simulate a new purchase">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="zap" size={22} color={colors.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt v="heading">Test a purchase</Txt>
            <Txt v="small" c={colors.text2} style={{ marginTop: 2 }}>
              See how it changes your future balance, reserve and goals before you commit.
            </Txt>
          </View>
        </View>
        <View style={{ flexDirection: 'row', marginTop: space.lg, gap: space.md }}>
          <View style={{ flex: 1 }}>
            <Txt v="caption" c={colors.text2}>
              Available today
            </Txt>
            <Txt v="amountM" c={pos.available < 0 ? colors.negative : colors.text}>
              {fmt.money(pos.available)}
            </Txt>
          </View>
          <Button title="New simulation" icon="plus" onPress={startNew} small style={{ alignSelf: 'flex-end' }} />
        </View>
      </Glass>

      <Section title="Saved simulations" action={sims.length > 1 ? 'Compare' : undefined} onAction={() => router.push('/simulator/compare')}>
        {sims.length ? (
          <Card padded={false} style={{ paddingHorizontal: space.lg }}>
            {sims.map((s, i) => {
              const r = simulationVerdict(data, s, today);
              return (
                <View key={s.id}>
                  {i ? <Divider /> : null}
                  <ListRow
                    icon={VERDICT_STYLE[r.verdict].icon}
                    iconColor={VERDICT_STYLE[r.verdict].color}
                    title={s.name}
                    subtitle={
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3, flexWrap: 'wrap' }}>
                        <VerdictBadge verdict={r.verdict} small />
                        {s.committedAt ? <Badge tone="info" icon="check-square" label="In plan" small /> : null}
                        <Txt v="caption" c={colors.muted}>
                          {METHOD_LABELS[s.input.method]} · {fmt.short(s.input.date < today && !s.committedAt ? today : s.input.date)}
                        </Txt>
                      </View>
                    }
                    value={fmt.money(s.input.price ?? 0, { cents: false })}
                    onPress={() => open(s)}
                  />
                </View>
              );
            })}
          </Card>
        ) : (
          <EmptyState icon="zap" title="No saved simulations" body="Simulations you save appear here, re-evaluated against your latest forecast every time you open them." action="Simulate a purchase" onAction={startNew} />
        )}
        {sims.length ? (
          <Txt v="caption" c={colors.muted} style={{ marginTop: space.sm }}>
            Verdicts update automatically when your balances, bills or income change.
          </Txt>
        ) : null}
      </Section>

      <Section title="Other tools">
        <Card padded={false} style={{ paddingHorizontal: space.lg }}>
          <ListRow icon="sliders" title="Scenario Lab" subtitle="Test life changes: a new job, a move, losing income" onPress={() => router.push('/scenarios')} />
          <Divider />
          <ListRow icon="maximize-2" title="How much can I spend?" subtitle="Find the largest purchase that keeps your reserve intact" onPress={() => {
            useDraft.getState().set({ ...defaultPurchaseInput(today, defaultAccountId(data)), name: 'Purchase', price: 100 });
            router.push({ pathname: '/simulator/result', params: { focus: 'max' } });
          }} />
        </Card>
      </Section>

      <Section title="How verdicts work">
        <Card>
          {VERDICT_ORDER.map((v, i) => (
            <View key={v} style={{ marginTop: i ? space.md : 0 }}>
              <VerdictBadge verdict={v} small />
              <Txt v="small" c={colors.text2} style={{ marginTop: 4 }}>
                {VERDICT_RULES[v]}
              </Txt>
            </View>
          ))}
          <Txt v="caption" c={colors.muted} style={{ marginTop: space.lg }}>
            Each purchase is compared with your forecast without it, over at least {data.prefs.affordability.minHorizonMonths} months or until the last payment. Problems your plan already has are shown separately and do not count against the purchase. {VERDICT_LABELS.comfortable} also requires a buffer of at least {Math.round(data.prefs.affordability.comfortableShareOfBaseline * 100)}% of your lowest available cash without the purchase.
          </Txt>
        </Card>
      </Section>
    </Screen>
  );
}
