import React, { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { FormScreen } from '../../ui/Screen';
import { Button, Note } from '../../ui/core';
import { DateField, Disclosure, MoneyField, SegmentField, SelectField, TextField } from '../../ui/fields';
import { space } from '../../theme/tokens';
import { useApp, useData } from '../../state/store';
import { useToday } from '../../state/derived';
import { accountOptions, blankAsset } from '../../state/factories';
import { ASSET_LABELS } from '../../state/labels';
import type { AssetType, Liquidity } from '../../domain/types';
import { confirm } from '../../lib/confirm';
import { haptic } from '../../lib/haptics';

export default function AssetForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const data = useData();
  const today = useToday();
  const existing = data.assets.find((a) => a.id === id);
  const [a, setA] = useState(() => existing ?? blankAsset(today, data.prefs.currency));
  const [error, setError] = useState<string | null>(null);
  const save = () => {
    if (!a.name.trim()) return setError('Give the asset a name.');
    const valuations = existing && existing.value !== a.value ? [...a.valuations, { date: existing.valuationDate, value: existing.value }] : a.valuations;
    useApp.getState().upsert('assets', { ...a, name: a.name.trim(), valuations, valuationDate: existing && existing.value !== a.value ? today : a.valuationDate });
    haptic('success');
    router.back();
  };
  const del = async () => {
    if (existing && (await confirm('Delete asset?', 'It will no longer count toward net worth.', 'Delete', true))) {
      useApp.getState().remove('assets', existing.id);
      router.back();
    }
  };
  return (
    <FormScreen title={existing ? 'Edit asset' : 'New asset'} onSave={save}>
      <TextField label="Name" value={a.name} onChangeText={(name) => { setA({ ...a, name }); setError(null); }} placeholder="Car" error={error} />
      <SelectField label="Type" value={a.type} options={(Object.keys(ASSET_LABELS) as AssetType[]).map((k) => ({ key: k, label: ASSET_LABELS[k] }))} onChange={(type) => setA({ ...a, type, liquidity: type === 'vehicle' || type === 'real_estate' ? 'illiquid' : type === 'retirement' ? 'restricted' : 'liquid' })} />
      <MoneyField label="Current value" value={a.value || null} onChange={(v) => setA({ ...a, value: v ?? 0 })} hint={existing ? 'Changing it keeps the previous value in the valuation history.' : undefined} />
      <SegmentField label="How quickly could you sell it?" value={a.liquidity} options={[{ key: 'liquid' as Liquidity, label: 'Days' }, { key: 'restricted' as Liquidity, label: 'Restricted' }, { key: 'illiquid' as Liquidity, label: 'Months' }]} onChange={(liquidity) => setA({ ...a, liquidity })} />
      <SelectField label="Held inside an account" hint="If this is a holding in one of your investment accounts, link it so it is not counted twice." value={a.accountId ?? ''} options={[{ key: '', label: 'No, it is separate' }, ...accountOptions(data, (x) => x.type === 'investment' || x.type === 'other')]} onChange={(v) => setA({ ...a, accountId: v || null })} />
      <Disclosure title="Purchase details">
        <MoneyField label="Purchase price" value={a.purchaseValue ?? null} onChange={(purchaseValue) => setA({ ...a, purchaseValue })} />
        <DateField label="Acquired on" optional value={a.acquisitionDate ?? null} onChange={(acquisitionDate) => setA({ ...a, acquisitionDate })} maximumDate={today} />
        <TextField label="Notes" value={a.notes ?? ''} onChangeText={(notes) => setA({ ...a, notes })} multiline />
      </Disclosure>
      <Note>Values are entered by you. No market prices are fetched.</Note>
      {existing ? <Button title="Delete asset" variant="destructive" icon="trash-2" onPress={del} style={{ marginTop: space.lg }} /> : null}
    </FormScreen>
  );
}
