import React from 'react';
import { View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Badge, Button, Card, Divider, EmptyState, Section, Txt } from '../ui/core';
import { colors, space } from '../theme/tokens';
import { useApp, useData } from '../state/store';
import { memo, useFormat, useToday } from '../state/derived';
import { actualVsForecast } from '../domain/reports';
import { categoryName } from '../state/factories';
import { notify } from '../lib/confirm';

export default function ActualVsForecast() {
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const list = memo(data, `avf:${today}`, () => actualVsForecast(data, today));
  return (
    <Screen back eyebrow="Insight" title="Actual vs forecast" subtitle="How earlier forecasts compared with what you recorded. Snapshots are never rewritten.">
      {!list.length ? <EmptyState icon="git-commit" title="No snapshots yet" body="A forecast snapshot is saved automatically each month. Come back next month to compare." /> : null}
      {list.map((p) => (
        <Section key={p.period} title={fmt.month(p.period, true)} subtitle={`Forecast taken ${fmt.date(p.snapshot.startDate, { year: true })}${p.snapshot.automatic ? ' (automatic)' : ''}`}>
          <Card>
            {!p.complete ? <Badge tone="info" label="Month in progress" small style={{ alignSelf: 'flex-start', marginBottom: space.sm }} /> : null}
            <View style={{ flexDirection: 'row', marginBottom: 4 }}>
              <Txt v="caption" c={colors.muted} style={{ flex: 1.3 }}>
                {' '}
              </Txt>
              <Txt v="caption" c={colors.muted} style={{ flex: 1, textAlign: 'right' }}>Forecast</Txt>
              <Txt v="caption" c={colors.muted} style={{ flex: 1, textAlign: 'right' }}>Actual</Txt>
              <Txt v="caption" c={colors.muted} style={{ flex: 1, textAlign: 'right' }}>Difference</Txt>
            </View>
            {p.rows.map((r) => {
              const good = r.variance === 0 ? null : (r.variance > 0) === (r.goodWhen === 'higher');
              return (
                <View key={r.label}>
                  <Divider />
                  <View style={{ flexDirection: 'row', paddingVertical: 8, alignItems: 'center' }}>
                    <Txt v="small" style={{ flex: 1.3 }}>{r.label}</Txt>
                    <Txt v="num" c={colors.text2} style={{ flex: 1, textAlign: 'right' }}>{fmt.money(r.forecast, { cents: false })}</Txt>
                    <Txt v="num" style={{ flex: 1, textAlign: 'right' }}>{fmt.money(r.actual, { cents: false })}</Txt>
                    <Txt v="num" c={good == null ? colors.text2 : good ? colors.positive : colors.warning} style={{ flex: 1, textAlign: 'right' }}>
                      {r.variance > 0 ? '+' : ''}{fmt.money(r.variance, { cents: false })}
                      {r.percent != null && Math.abs(r.percent) >= 0.01 ? `\n${r.percent > 0 ? '+' : ''}${Math.round(r.percent * 100)}%` : ''}
                    </Txt>
                  </View>
                </View>
              );
            })}
            {p.categories.filter((c) => Math.abs(c.variance) >= 2000).slice(0, 4).length ? (
              <>
                <Txt v="label" c={colors.muted} style={{ marginTop: space.md, marginBottom: 4 }}>Biggest category differences</Txt>
                {p.categories.filter((c) => Math.abs(c.variance) >= 2000).slice(0, 4).map((c) => (
                  <Txt key={c.categoryId} v="small" c={colors.text2}>
                    {categoryName(data, c.categoryId)}: {c.variance > 0 ? 'over' : 'under'} by {fmt.money(Math.abs(c.variance), { cents: false })}
                  </Txt>
                ))}
              </>
            ) : null}
            {p.purchases.map((x) => (
              <Txt key={x.name + x.date} v="small" c={colors.text2} style={{ marginTop: 4 }}>
                Planned purchase {x.name}: {x.status === 'recorded' ? 'recorded' : x.status === 'upcoming' ? 'still upcoming' : 'not recorded'}
              </Txt>
            ))}
          </Card>
        </Section>
      ))}
      <Button title="Save a forecast snapshot now" variant="secondary" icon="camera" style={{ marginTop: space.xl }} onPress={() => { useApp.getState().takeForecastSnapshot(); notify('Snapshot saved', 'Future months can be compared with today’s forecast.'); }} />
      <Txt v="caption" c={colors.muted} style={{ marginTop: space.md }}>
        Differences in green went in your favour (more income, less spending). Accuracy depends on recording transactions; unrecorded spending looks like a saving.
      </Txt>
    </Screen>
  );
}
