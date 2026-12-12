import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { colors, radius, space } from '../theme/tokens';
import { Badge, Button, Card, Icon, IconButton, IconName, ListRow, Tone, Txt, toneColor } from './core';
import { DateField, MoneyField, SelectField } from './fields';
import { Sheet } from './Sheet';
import { useApp, useData } from '../state/store';
import { useFormat, useToday } from '../state/derived';
import { paymentAccountOptions, liquidAccountOptions, categoryIcon } from '../state/factories';
import type { Alert, AlertSeverity } from '../domain/health';
import { HEALTH_LABELS, HealthStatus } from '../domain/health';
import type { UpcomingItem } from '../domain/planning';
import { Verdict, VERDICT_LABELS } from '../domain/purchase';
import { relativeDays } from '../domain/dates';
import { haptic } from '../lib/haptics';

// ─── Verdicts ───────────────────────────────────────────────────────────────

export const VERDICT_STYLE: Record<Verdict, { tone: Tone; icon: IconName; color: string }> = {
  comfortable: { tone: 'positive', icon: 'check-circle', color: colors.positive },
  affordable: { tone: 'accent2', icon: 'check', color: colors.accent2 },
  stretch: { tone: 'warning', icon: 'alert-circle', color: colors.warning },
  high_risk: { tone: 'negative', icon: 'alert-triangle', color: '#FB923C' },
  not_affordable: { tone: 'negative', icon: 'x-octagon', color: colors.negative },
  insufficient_data: { tone: 'neutral', icon: 'help-circle', color: colors.text2 },
};

export function VerdictBadge({ verdict, small }: { verdict: Verdict; small?: boolean }) {
  const s = VERDICT_STYLE[verdict];
  return <Badge tone={s.tone} icon={s.icon} label={VERDICT_LABELS[verdict]} small={small} />;
}

// ─── Health ─────────────────────────────────────────────────────────────────

export const HEALTH_STYLE: Record<HealthStatus, { tone: Tone; icon: IconName }> = {
  strong: { tone: 'positive', icon: 'check-circle' },
  stable: { tone: 'accent2', icon: 'check' },
  attention: { tone: 'warning', icon: 'alert-circle' },
  at_risk: { tone: 'negative', icon: 'alert-triangle' },
  insufficient: { tone: 'neutral', icon: 'help-circle' },
};

export function HealthBadge({ status, small }: { status: HealthStatus; small?: boolean }) {
  const s = HEALTH_STYLE[status];
  return <Badge tone={s.tone} icon={s.icon} label={HEALTH_LABELS[status]} small={small} />;
}

// ─── Alerts ─────────────────────────────────────────────────────────────────

export const SEVERITY_STYLE: Record<AlertSeverity, { tone: Tone; label: string }> = {
  critical: { tone: 'negative', label: 'Critical' },
  warning: { tone: 'warning', label: 'Warning' },
  attention: { tone: 'info', label: 'Attention' },
  positive: { tone: 'positive', label: 'Good news' },
  info: { tone: 'neutral', label: 'Info' },
};

export function AlertCard({ alert, compact }: { alert: Alert; compact?: boolean }) {
  const s = SEVERITY_STYLE[alert.severity];
  const t = toneColor[s.tone];
  const [why, setWhy] = useState(false);
  return (
    <Card style={[{ marginBottom: space.sm, borderLeftWidth: 3, borderLeftColor: s.tone === 'neutral' ? colors.muted : t.fg }]} onPress={alert.route ? () => router.push(alert.route as any) : undefined} accessibilityLabel={`${s.label}: ${alert.title}. ${alert.body}`}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
        <Icon name={s.tone === 'neutral' ? 'bell' : t.icon} size={17} color={s.tone === 'neutral' ? colors.text2 : t.fg} style={{ marginTop: 2 }} />
        <View style={{ flex: 1 }}>
          <Txt v="caption" c={s.tone === 'neutral' ? colors.text2 : t.fg}>
            {s.label.toUpperCase()}
          </Txt>
          <Txt v="bodyMedium" style={{ marginTop: 2 }}>
            {alert.title}
          </Txt>
          <Txt v="small" c={colors.text2} style={{ marginTop: 2 }} numberOfLines={compact ? 2 : undefined}>
            {alert.body}
          </Txt>
          {!compact ? (
            <Pressable onPress={() => setWhy(!why)} accessibilityRole="button" style={{ marginTop: 6 }}>
              <Txt v="caption" c={colors.accent}>
                {why ? 'Hide basis' : 'Why am I seeing this?'}
              </Txt>
            </Pressable>
          ) : null}
          {why ? (
            <Txt v="caption" c={colors.muted} style={{ marginTop: 4 }}>
              {alert.basis}
            </Txt>
          ) : null}
        </View>
        {alert.dismissible ? <IconButton name="x" size={16} color={colors.muted} label={`Dismiss ${alert.title}`} onPress={() => useApp.getState().dismissAlert(alert.key)} /> : null}
      </View>
    </Card>
  );
}

// ─── Upcoming items ─────────────────────────────────────────────────────────

const KIND_ICON: Record<UpcomingItem['kind'], IconName> = { bill: 'file-text', subscription: 'repeat', debt: 'credit-card', income: 'arrow-down-left', savings: 'target', scheduled: 'calendar' };

export function UpcomingRow({ item, onPress }: { item: UpcomingItem; onPress?: () => void }) {
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const income = item.kind === 'income';
  const icon = item.categoryId && !income ? categoryIcon(data, item.categoryId) : KIND_ICON[item.kind];
  return (
    <ListRow
      icon={icon}
      iconColor={item.overdue ? colors.negative : income ? colors.positive : colors.text2}
      iconBg={item.overdue ? colors.negativeSoft : income ? colors.positiveSoft : undefined}
      title={item.label}
      subtitle={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
          {item.overdue ? <Badge tone="negative" label="Overdue" small /> : item.status === 'due_today' ? <Badge tone="warning" label="Due today" small /> : null}
          <Txt v="small" c={colors.text2}>
            {item.overdue ? `Was due ${fmt.short(item.occurrence)}` : relativeDays(item.date, today)}
            {item.estimate ? ' · estimate' : ''}
          </Txt>
        </View>
      }
      value={`${income ? '+' : ''}${fmt.money(item.amount)}`}
      valueColor={income ? colors.positive : colors.text}
      onPress={onPress}
      accessibilityLabel={`${item.label}, ${fmt.money(item.amount)}, ${item.overdue ? 'overdue' : relativeDays(item.date, today)}`}
    />
  );
}

/** Confirm an expected occurrence: record it as an actual transaction linked to its schedule. */
export function MarkPaidSheet({ item, onClose }: { item: UpcomingItem | null; onClose: () => void }) {
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const [amount, setAmount] = useState<number | null>(item?.amount ?? null);
  const [date, setDate] = useState<string>(today);
  const [accountId, setAccountId] = useState<string | undefined>(item?.accountId);
  const [key, setKey] = useState<string | null>(null);
  if (item && item.key !== key) {
    setKey(item.key);
    setAmount(item.amount);
    // A payment is recorded as made today, whether the item was due earlier or later.
    setDate(today);
    setAccountId(item.accountId);
  }
  if (!item) return null;
  const income = item.kind === 'income';
  const verb = income ? 'received' : item.kind === 'savings' ? 'saved' : 'paid';
  return (
    <Sheet
      visible={!!item}
      onClose={onClose}
      title={item.label}
      footer={
        <View style={{ gap: space.sm }}>
          <Button
            title={`Mark as ${verb}`}
            icon="check"
            disabled={!amount}
            onPress={() => {
              useApp.getState().markPaid(item, { amount: amount ?? item.amount, date, accountId });
              haptic('success');
              onClose();
            }}
          />
          {item.sourceType !== 'transaction' ? (
            <Button
              title="Skip this occurrence"
              variant="ghost"
              onPress={() => {
                useApp.getState().skipOccurrence(item);
                onClose();
              }}
            />
          ) : null}
        </View>
      }
    >
      <Txt v="small" c={colors.text2} style={{ marginBottom: space.lg }}>
        Scheduled for {fmt.date(item.occurrence)}. Recording it updates your balance and removes it from the forecast, so it is never counted twice.
      </Txt>
      <MoneyField label={`Amount ${verb}`} value={amount} onChange={setAmount} hint={item.estimate ? 'The scheduled amount is an estimate. Enter what was actually charged.' : undefined} />
      <DateField label="Date" value={date} onChange={(d) => d && setDate(d)} maximumDate={today} />
      <SelectField label="Account" value={accountId ?? null} options={income ? liquidAccountOptions(data) : paymentAccountOptions(data)} onChange={setAccountId} />
    </Sheet>
  );
}

// ─── Misc ───────────────────────────────────────────────────────────────────

export function WorkspaceBadge() {
  const ws = useApp((s) => s.workspace);
  if (ws !== 'demo') return null;
  return <Badge tone="accent" icon="play-circle" label="Demo data" small />;
}

export function SummaryTile({ label, value, sub, color = colors.text, onPress, icon }: { label: string; value: string; sub?: string; color?: string; onPress?: () => void; icon?: IconName }) {
  return (
    <Card style={{ flex: 1, minWidth: 0 }} onPress={onPress} accessibilityLabel={`${label}: ${value}${sub ? `, ${sub}` : ''}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {icon ? <Icon name={icon} size={13} color={colors.text2} /> : null}
        <Txt v="caption" c={colors.text2} numberOfLines={1}>
          {label}
        </Txt>
      </View>
      <Txt v="amountM" c={color} style={{ marginTop: 6 }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Txt>
      {sub ? (
        <Txt v="caption" c={colors.muted} numberOfLines={2} style={{ marginTop: 2 }}>
          {sub}
        </Txt>
      ) : null}
    </Card>
  );
}

export function QuickAction({ icon, label, onPress, accent }: { icon: IconName; label: string; onPress: () => void; accent?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.qa, accent && { backgroundColor: colors.accentSoft, borderColor: 'rgba(180,167,250,0.3)' }, pressed && { opacity: 0.8 }]}>
      <Icon name={icon} size={18} color={accent ? colors.accent : colors.text} />
      <Txt v="caption" c={accent ? colors.accent : colors.text2} align="center" numberOfLines={2}>
        {label}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  qa: { flex: 1, minHeight: 72, borderRadius: radius.lg, backgroundColor: colors.elevated, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.glassBorder, alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 4, paddingVertical: space.md },
});
