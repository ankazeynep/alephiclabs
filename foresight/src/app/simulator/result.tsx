import React, { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Badge, Button, Card, Divider, Glass, Icon, KeyValue, Note, Section, Segmented, Txt } from '../../ui/core';
import { VERDICT_STYLE } from '../../ui/finance';
import { Legend, LineChart } from '../../charts';
import { colors, gradients, space } from '../../theme/tokens';
import { useApp, useData } from '../../state/store';
import { useFormat, useToday } from '../../state/derived';
import { useDraft } from '../../state/simDraft';
import { dataExcludingSimulation } from '../../state/simulations';
import { createCache, earliestAffordableDate, EarliestDateResult, evaluatePurchase, maxAffordable, MaxAffordableResult, TargetLevel, VERDICT_LABELS } from '../../domain/purchase';
import { MODE_LABELS } from '../../state/labels';
import type { ForecastMode, PurchaseSimulation } from '../../domain/types';
import { newId, nowStamp } from '../../domain/ids';
import { confirm, notify } from '../../lib/confirm';
import { haptic } from '../../lib/haptics';
import { BRAND } from '../../config/brand';

const REASON_ICON = { positive: 'check-circle', neutral: 'info', warning: 'alert-triangle', negative: 'x-circle' } as const;
const REASON_COLOR = { positive: colors.positive, neutral: colors.text2, warning: colors.warning, negative: colors.negative };

export default function SimulationResult() {
  const params = useLocalSearchParams<{ focus?: string }>();
  const allData = useData();
  const today = useToday();
  const fmt = useFormat();
  const input = useDraft((s) => s.input);
  const simId = useDraft((s) => s.simulationId);
  const saved = allData.simulations.find((s) => s.id === simId) ?? null;
  const data = dataExcludingSimulation(allData, saved?.committedAt ? saved.id : null);
  const [mode, setMode] = useState<ForecastMode>(allData.prefs.forecastMode);
  const [target, setTarget] = useState<TargetLevel>('affordable');
  const [maxRes, setMaxRes] = useState<MaxAffordableResult | null>(null);
  const [earliest, setEarliest] = useState<EarliestDateResult | null>(null);
  const [busy, setBusy] = useState<'max' | 'earliest' | null>(null);
  // One baseline cache per screen; stable across renders.
  const [cache] = useState(createCache);

  const result = useMemo(() => (input ? evaluatePurchase(data, input, { today, mode, cache }) : null), [data, input, today, mode, cache]);
  if (!input || !result) {
    return (
      <Screen back title="Simulation">
        <Note>Start a new simulation from the Simulator tab.</Note>
      </Screen>
    );
  }
  const r = result;
  const v = VERDICT_STYLE[r.verdict];
  const bf = r.baselineFacts;
  const pf = r.purchaseFacts;
  const insufficient = r.verdict === 'insufficient_data';

  const run = (kind: 'max' | 'earliest') => {
    setBusy(kind);
    setTimeout(() => {
      try {
        if (kind === 'max') setMaxRes(maxAffordable(data, input, target, { today, mode, cache }));
        else setEarliest(earliestAffordableDate(data, input, target, { today, mode, cache }));
      } finally {
        setBusy(null);
      }
    }, 30);
  };

  const save = (): PurchaseSimulation => {
    const stamp = nowStamp();
    const sim: PurchaseSimulation = saved ? { ...saved, name: input.name || saved.name, input, updatedAt: stamp } : { id: newId('sim_'), name: input.name || 'Purchase', input, createdAt: stamp, updatedAt: stamp, committedAt: null, committedRefs: null };
    useApp.getState().upsert('simulations', sim);
    useDraft.getState().set(input, sim.id);
    haptic('success');
    return sim;
  };

  const commit = async () => {
    const ok = await confirm(
      'Add to your plan?',
      `${input.name || 'This purchase'} will be added as ${r.plan.payments.length} scheduled payment${r.plan.payments.length > 1 ? 's' : ''}. Your forecast, alerts and budgets will include it. You can remove it later.`,
      'Add to plan',
    );
    if (!ok) return;
    if (saved?.committedAt) uncommit(saved, false);
    const sim = save();
    useApp.getState().commitSimulation(sim);
    notify('Added to your plan', 'The payments now appear in your forecast and in Activity under Scheduled.');
  };

  const uncommit = (sim: PurchaseSimulation, ask = true) => {
    const doIt = () =>
      useApp.getState().mutate((d) => ({
        ...d,
        transactions: d.transactions.filter((t) => !(t.link?.kind === 'simulation' && t.link.sourceId === sim.id && t.status === 'scheduled')),
        simulations: d.simulations.map((s) => (s.id === sim.id ? { ...s, committedAt: null, committedRefs: null, updatedAt: nowStamp() } : s)),
      }));
    if (!ask) return doIt();
    confirm('Remove from plan?', 'Scheduled payments that have not been recorded are removed. The simulation stays saved.', 'Remove', true).then((ok) => ok && doIt());
  };

  const remove = async () => {
    if (!saved) return;
    const ok = await confirm('Delete simulation?', saved.committedAt ? 'Its scheduled payments will also be removed from your plan.' : 'This cannot be undone.', 'Delete', true);
    if (!ok) return;
    if (saved.committedAt) uncommit(saved, false);
    useApp.getState().remove('simulations', saved.id);
    useDraft.getState().clear();
    router.back();
  };

  // Chart: daily low with and without the purchase.
  const days = r.withPurchase.days;
  const step = days.length > 400 ? 3 : days.length > 200 ? 2 : 1;
  const idx = days.map((_, i) => i).filter((i) => i % step === 0 || i === days.length - 1);
  const baseVals = idx.map((i) => (r.baseline.days[i]?.lowAvailable ?? 0) / 100);
  const withVals = idx.map((i) => days[i].lowAvailable / 100);
  const labels = idx.map((i) => fmt.short(days[i].date));

  return (
    <Screen
      back
      eyebrow={saved ? (saved.committedAt ? 'Saved · in your plan' : 'Saved simulation') : 'Simulation'}
      title={input.name || 'Purchase'}
      subtitle={`${fmt.money(input.price ?? 0, { always: true })} · ${fmt.date(input.date, { year: true })}`}
      footer={
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Button title="Edit" icon="edit-2" variant="secondary" onPress={() => router.push('/simulator/new')} style={{ flex: 1 }} />
          <Button title={saved ? 'Update' : 'Save'} icon="bookmark" variant="secondary" onPress={() => save()} style={{ flex: 1 }} disabled={insufficient} />
          <Button title={saved?.committedAt ? 'Re-add' : 'Add to plan'} icon="check-square" onPress={commit} style={{ flex: 1.3 }} disabled={insufficient} />
        </View>
      }
    >
      <Segmented small options={(['conservative', 'base', 'optimistic'] as ForecastMode[]).map((k) => ({ key: k, label: MODE_LABELS[k] }))} value={mode} onChange={setMode} />

      <Glass gradient={gradients.simulator} style={{ marginTop: space.lg }} accessibilityLabel={`Verdict: ${VERDICT_LABELS[r.verdict]}. ${r.summary}`}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: v.color }}>
            <Icon name={v.icon} size={24} color={v.color} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt v="label" c={colors.text2}>
              Verdict · {MODE_LABELS[mode]} forecast
            </Txt>
            <Txt v="title" c={v.color}>
              {VERDICT_LABELS[r.verdict]}
            </Txt>
          </View>
        </View>
        <Txt v="body" style={{ marginTop: space.lg }}>
          {r.summary}
        </Txt>
        {!insufficient ? (
          <View style={{ flexDirection: 'row', marginTop: space.lg, gap: space.md }}>
            <Metric label="Available today" value={fmt.money(r.availableNow)} />
            <Metric label="Right after" value={fmt.money(r.availableNow + r.immediateImpact)} color={r.availableNow + r.immediateImpact < 0 ? colors.negative : colors.text} />
            <Metric label="Lowest available" value={fmt.money(pf.availableMin)} sub={fmt.short(pf.availableMinDate)} color={pf.availableMin < 0 ? colors.warning : colors.text} />
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 6, marginTop: space.lg, flexWrap: 'wrap' }}>
          <Badge tone={r.confidence === 'high' ? 'positive' : r.confidence === 'medium' ? 'info' : 'warning'} icon="activity" label={`${r.confidence[0].toUpperCase()}${r.confidence.slice(1)} confidence`} small />
          {r.reliesOnUncertainIncome ? <Badge tone="warning" label="Relies on unconfirmed income" small /> : null}
        </View>
      </Glass>

      {r.plan.missing.length ? (
        <Note tone="warning" style={{ marginTop: space.lg }}>
          To assess this purchase, add {r.plan.missing.join(', ')}.
        </Note>
      ) : null}

      {!insufficient ? (
        <>
          <Section title="Why">
            <Card>
              {r.reasons.map((x, i) => (
                <View key={i} style={{ flexDirection: 'row', gap: space.md, marginTop: i ? space.md : 0 }}>
                  <Icon name={REASON_ICON[x.tone]} size={16} color={REASON_COLOR[x.tone]} style={{ marginTop: 2 }} />
                  <Txt v="small" style={{ flex: 1 }}>
                    {x.text}
                  </Txt>
                </View>
              ))}
            </Card>
          </Section>

          {r.baselineIssues.length ? (
            <Section title="Already in your plan" subtitle="These exist without this purchase and are not counted against it.">
              {r.baselineIssues.map((x, i) => (
                <Note key={i} tone={x.tone === 'negative' ? 'negative' : x.tone === 'warning' ? 'warning' : 'neutral'} style={{ marginBottom: space.sm }}>
                  {x.text}
                </Note>
              ))}
            </Section>
          ) : null}

          <Section title="Available cash with and without it" subtitle="Daily low point after money set aside and your reserve. Below zero means dipping under your reserve.">
            <Card>
              {!fmt.hidden ? (
                <LineChart
                  series={[
                    { key: 'base', values: baseVals, color: colors.text2, dashed: true, label: 'Without' },
                    { key: 'with', values: withVals, color: v.color, label: 'With', width: 2.4 },
                  ]}
                  labels={labels}
                  height={180}
                  formatValue={(x) => fmt.money(Math.round(x * 100))}
                  accessibilityLabel={`Available cash over the forecast. Without the purchase the lowest point is ${fmt.money(bf.availableMin)}; with it, ${fmt.money(pf.availableMin)} on ${fmt.date(pf.availableMinDate)}.`}
                />
              ) : (
                <Txt v="small" c={colors.text2}>
                  Balances are hidden.
                </Txt>
              )}
              <Legend items={[{ label: 'Without purchase', color: colors.text2, dashed: true }, { label: 'With purchase', color: v.color }]} />
              <Divider style={{ marginVertical: space.md }} />
              <KeyValue label="Lowest available cash, without" value={fmt.money(bf.availableMin)} hint={fmt.date(bf.availableMinDate)} />
              <KeyValue label="Lowest available cash, with" value={fmt.money(pf.availableMin)} hint={fmt.date(pf.availableMinDate)} valueColor={pf.availableMin < 0 ? colors.warning : colors.text} />
              {pf.reserveStart && pf.reserveStart !== bf.reserveStart ? <KeyValue label="First day below reserve" value={fmt.short(pf.reserveStart)} valueColor={colors.warning} /> : null}
              {pf.gapStart && pf.gapStart !== bf.gapStart ? <KeyValue label="Funding gap starts" value={fmt.short(pf.gapStart)} valueColor={colors.negative} /> : null}
              <KeyValue label="Months with a payment" value={String(r.monthsAffected.length)} />
              <Txt v="caption" c={colors.muted} style={{ marginTop: space.sm }}>
                Evaluated through {fmt.date(r.horizonEnd, { year: true })}.
              </Txt>
            </Card>
          </Section>

          {r.goalsAtRisk.length ? (
            <Section title="Goals that would be used">
              <Card>
                {r.goalsAtRisk.map((g) => (
                  <KeyValue key={g.id} label={g.name} value={fmt.money(g.amount)} valueColor={colors.negative} />
                ))}
              </Card>
            </Section>
          ) : null}

          <Section title="Cost">
            <Card>
              <KeyValue label="Price" value={fmt.money(r.plan.price, { always: true })} />
              <KeyValue label="Financing cost" value={r.plan.financingCost == null ? 'Unknown' : fmt.money(r.plan.financingCost, { always: true })} valueColor={r.plan.financingCost ? colors.warning : colors.text} />
              {r.plan.periodicPayment ? <KeyValue label={`Payment ${r.plan.periodicLabel}`} value={fmt.money(r.plan.periodicPayment, { always: true })} /> : null}
              <KeyValue label="Total commitment" hint="Including extras and ownership costs in the evaluated period" value={fmt.money(r.plan.totalCommitment, { always: true })} strong />
              <KeyValue label="Last payment" value={fmt.date(r.plan.lastPaymentDate, { year: true })} />
              {r.plan.warnings.map((w) => (
                <Note key={w} tone="warning" style={{ marginTop: space.sm }}>
                  {w}
                </Note>
              ))}
            </Card>
          </Section>

          <Section title="Find a better option">
            <Card>
              <Txt v="smallMedium" c={colors.text2} style={{ marginBottom: space.sm }}>
                Target level
              </Txt>
              <Segmented
                small
                options={[
                  { key: 'comfortable', label: 'Comfortable' },
                  { key: 'affordable', label: 'Affordable' },
                  { key: 'stretch', label: 'Stretch' },
                ]}
                value={target}
                onChange={(t) => {
                  setTarget(t);
                  setMaxRes(null);
                  setEarliest(null);
                }}
              />
              <View style={{ marginTop: space.lg, gap: space.sm }}>
                <Button title="Maximum price I can afford" icon="maximize-2" variant="secondary" onPress={() => run('max')} loading={busy === 'max'} />
                {maxRes ? (
                  <ResultLine
                    ok={maxRes.status === 'ok'}
                    text={maxRes.status === 'ok' ? `Up to ${fmt.money(maxRes.amount, { always: true, cents: false })} on ${fmt.short(input.date)} with this payment method stays ${VERDICT_LABELS[target].toLowerCase()} or better.` : maxRes.message}
                    action={maxRes.status === 'ok' ? { label: 'Use this price', onPress: () => useDraft.getState().patch({ price: maxRes.amount, scheduleOverrides: null }) } : undefined}
                  />
                ) : null}
                <Button title="Earliest date it would be affordable" icon="calendar" variant="secondary" onPress={() => run('earliest')} loading={busy === 'earliest'} />
                {earliest ? (
                  <ResultLine
                    ok={earliest.status === 'ok' || earliest.status === 'today'}
                    text={earliest.status === 'today' ? `It already meets ${VERDICT_LABELS[target].toLowerCase()} today.` : earliest.status === 'ok' && earliest.date ? `From ${fmt.date(earliest.date, { weekday: true, year: true })} this purchase would be ${VERDICT_LABELS[earliest.verdict!].toLowerCase()}.` : earliest.message}
                    action={earliest.status === 'ok' && earliest.date ? { label: 'Use this date', onPress: () => useDraft.getState().patch({ date: earliest.date!, firstPaymentDate: null }) } : undefined}
                  />
                ) : null}
                <Button title="Compare payment strategies" icon="columns" variant="secondary" onPress={() => router.push('/simulator/strategies')} />
                {busy ? <ActivityIndicator color={colors.accent} /> : null}
              </View>
            </Card>
          </Section>
        </>
      ) : null}

      {r.confidenceNotes.length ? (
        <Section title="About this assessment">
          <Card>
            {r.confidenceNotes.map((n) => (
              <Txt key={n} v="small" c={colors.text2} style={{ marginBottom: 6 }}>
                • {n}
              </Txt>
            ))}
          </Card>
        </Section>
      ) : null}

      {saved ? (
        <Section title="Manage">
          <View style={{ gap: space.sm }}>
            {saved.committedAt ? <Button title="Remove from plan" icon="minus-square" variant="secondary" onPress={() => uncommit(saved)} /> : null}
            <Button title="Delete simulation" icon="trash-2" variant="destructive" onPress={remove} />
          </View>
        </Section>
      ) : null}

      <Txt v="caption" c={colors.muted} style={{ marginTop: space.xl }}>
        {BRAND.disclaimer}
      </Txt>
      {params.focus === 'max' && !maxRes && !busy ? <FocusMax onRun={() => run('max')} /> : null}
    </Screen>
  );
}

/** Opened from "How much can I spend?": run the maximum search once on arrival. */
function FocusMax({ onRun }: { onRun: () => void }) {
  const done = useRef(false);
  React.useEffect(() => {
    if (!done.current) {
      done.current = true;
      onRun();
    }
  }, [onRun]);
  return null;
}

function Metric({ label, value, sub, color = colors.text }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <Txt v="caption" c={colors.text2} numberOfLines={1}>
        {label}
      </Txt>
      <Txt v="amountM" c={color} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Txt>
      {sub ? (
        <Txt v="caption" c={colors.muted}>
          {sub}
        </Txt>
      ) : null}
    </View>
  );
}

function ResultLine({ ok, text, action }: { ok: boolean; text: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View style={{ padding: space.md, borderRadius: 12, backgroundColor: ok ? colors.accent2Soft : 'rgba(255,255,255,0.04)' }}>
      <Txt v="small">{text}</Txt>
      {action ? <Button title={action.label} small variant="ghost" onPress={action.onPress} style={{ alignSelf: 'flex-start', marginTop: 4, paddingHorizontal: 0 }} /> : null}
    </View>
  );
}
