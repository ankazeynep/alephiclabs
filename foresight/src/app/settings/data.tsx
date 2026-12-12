import React, { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '../../ui/Screen';
import { Button, Card, KeyValue, Note, Section, Txt } from '../../ui/core';
import { colors, space } from '../../theme/tokens';
import { useApp, useData } from '../../state/store';
import { getForecast, useToday } from '../../state/derived';
import { forecastCsv, makeBackup, transactionsCsv, validateBackup, ValidationResult } from '../../domain/backup';
import { addMonths } from '../../domain/dates';
import { BRAND } from '../../config/brand';
import { exportText, pickTextFile } from '../../lib/files';
import { confirm, notify } from '../../lib/confirm';
import { haptic } from '../../lib/haptics';

export default function DataSettings() {
  const data = useData();
  const today = useToday();
  const ws = useApp((s) => s.workspace);
  const [busy, setBusy] = useState<string | null>(null);
  const [pending, setPending] = useState<ValidationResult | null>(null);
  const prefix = `${BRAND.name.toLowerCase()}-${ws}-${today}`;

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    try {
      await fn();
    } catch (e: any) {
      notify('Something went wrong', String(e?.message ?? e));
    } finally {
      setBusy(null);
    }
  };

  const exportBackup = () => run('json', () => exportText(`${prefix}.json`, JSON.stringify(makeBackup(data, BRAND.name), null, 2), 'application/json'));
  const exportTx = () => run('tx', () => exportText(`${prefix}-transactions.csv`, transactionsCsv(data), 'text/csv'));
  const exportFc = (g: 'monthly' | 'daily') => run(g, () => exportText(`${prefix}-forecast-${g}.csv`, forecastCsv(getForecast(data, today, addMonths(today, 12), data.prefs.forecastMode), data, g), 'text/csv'));

  const pick = () =>
    run('import', async () => {
      const text = await pickTextFile();
      if (text == null) return;
      let raw: unknown;
      try {
        raw = JSON.parse(text);
      } catch {
        setPending({ ok: false, errors: ['The file is not valid JSON.'], warnings: [] });
        return;
      }
      setPending(validateBackup(raw, today));
    });

  const applyImport = async () => {
    if (!pending?.ok || !pending.data) return;
    const ok = await confirm('Replace your data?', 'Your personal plan on this device will be replaced by the backup. The demo is not affected. Export a backup first if you might need the current data.', 'Replace', true);
    if (!ok) return;
    await useApp.getState().importPersonal(pending.data);
    haptic('success');
    setPending(null);
    router.replace('/(tabs)');
  };

  return (
    <Screen back title="Export and import">
      <Note>{BRAND.storageNotice}</Note>
      <Section title="Export">
        <Card>
          <Txt v="small" c={colors.text2} style={{ marginBottom: space.md }}>
            Files are created on this device and handed to the share sheet. {BRAND.name} never uploads them. Exported files are not encrypted, so store them somewhere safe.
          </Txt>
          <View style={{ gap: space.sm }}>
            <Button title="Full backup (JSON)" icon="archive" variant="secondary" onPress={exportBackup} loading={busy === 'json'} />
            <Button title="Transactions (CSV)" icon="file-text" variant="secondary" onPress={exportTx} loading={busy === 'tx'} />
            <Button title="12-month forecast by month (CSV)" icon="trending-up" variant="secondary" onPress={() => exportFc('monthly')} loading={busy === 'monthly'} />
            <Button title="12-month forecast by day (CSV)" icon="calendar" variant="secondary" onPress={() => exportFc('daily')} loading={busy === 'daily'} />
          </View>
          {ws === 'demo' ? <Txt v="caption" c={colors.muted} style={{ marginTop: space.md }}>You are exporting the fictional demo data.</Txt> : null}
        </Card>
      </Section>

      <Section title="Import a backup" subtitle="Restores a JSON backup made by this app into your personal plan.">
        <Card>
          <Button title="Choose a backup file" icon="upload" variant="secondary" onPress={pick} loading={busy === 'import'} />
          {pending ? (
            <View style={{ marginTop: space.lg }}>
              {pending.ok ? (
                <>
                  <Note tone="positive">The backup is valid.</Note>
                  <View style={{ marginTop: space.md }}>
                    {Object.entries(pending.summary ?? {}).filter(([, n]) => n > 0).map(([k, n]) => (
                      <KeyValue key={k} label={k} value={String(n)} />
                    ))}
                  </View>
                  {pending.warnings.map((w) => (
                    <Note key={w} tone="warning" style={{ marginTop: space.sm }}>{w}</Note>
                  ))}
                  <Button title="Replace my data with this backup" variant="destructive" style={{ marginTop: space.md }} onPress={applyImport} />
                  <Button title="Cancel" variant="ghost" onPress={() => setPending(null)} />
                </>
              ) : (
                <>
                  <Note tone="negative">This file cannot be imported. Nothing was changed.</Note>
                  {pending.errors.slice(0, 8).map((e) => (
                    <Txt key={e} v="small" c={colors.text2} style={{ marginTop: 4 }}>• {e}</Txt>
                  ))}
                </>
              )}
            </View>
          ) : null}
        </Card>
      </Section>

      <Section title="Delete">
        <Card>
          <Txt v="small" c={colors.text2} style={{ marginBottom: space.md }}>
            Permanently removes your personal plan from this device. There is no cloud copy, so this cannot be undone unless you have a backup.
          </Txt>
          <Button
            title="Delete my personal data"
            icon="trash-2"
            variant="destructive"
            onPress={async () => {
              const ok = await confirm('Delete all personal data?', 'Accounts, transactions, plans and settings in your personal workspace will be erased from this device.', 'Delete everything', true);
              if (!ok) return;
              await useApp.getState().clearPersonal();
              if (!useApp.getState().data) router.replace('/onboarding');
            }}
          />
        </Card>
      </Section>
    </Screen>
  );
}
