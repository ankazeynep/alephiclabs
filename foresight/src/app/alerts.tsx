import React from 'react';
import { Screen } from '../ui/Screen';
import { Button, EmptyState, Note } from '../ui/core';
import { AlertCard } from '../ui/finance';
import { space } from '../theme/tokens';
import { useApp, useData } from '../state/store';
import { useAlerts } from '../state/derived';

export default function Alerts() {
  const alerts = useAlerts();
  const data = useData();
  return (
    <Screen back title="Alerts" subtitle="Generated from your forecast, bills, budgets and goals. Shown in the app only.">
      {alerts.length ? alerts.map((a) => <AlertCard key={a.key} alert={a} />) : <EmptyState icon="bell" title="All clear" body="Nothing needs your attention right now." />}
      {data.dismissedAlerts.length ? <Button title={`Restore ${data.dismissedAlerts.length} dismissed`} variant="ghost" small onPress={() => useApp.getState().mutate((d) => ({ ...d, dismissedAlerts: [] }))} style={{ marginTop: space.md }} /> : null}
      <Note style={{ marginTop: space.lg }}>This prototype does not send push notifications. Alerts appear here and on Home when you open the app.</Note>
    </Screen>
  );
}
