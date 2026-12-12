import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Screen } from '../../ui/Screen';
import { Badge, Card, Divider, IconButton, KeyValue, ListRow, Section, Txt } from '../../ui/core';
import { colors, radius, space } from '../../theme/tokens';
import { useData } from '../../state/store';
import { useForecast, useFormat, useToday } from '../../state/derived';
import { addMonthKey, daysInMonth, makeDate, monthKey, parts, weekday, weekdayName } from '../../domain/dates';
import type { ForecastDay } from '../../domain/forecast';

/** Month grid of the forecast. Each day shows its net flow and is marked by how low cash gets. */
export default function Calendar() {
  const data = useData();
  const today = useToday();
  const fmt = useFormat();
  const f = useForecast({ months: 12 });
  const [month, setMonth] = useState(monthKey(today));
  const [selected, setSelected] = useState<string>(today);
  const byDate = new Map<string, ForecastDay>(f.days.map((d) => [d.date, d]));
  const { y, m } = parts(`${month}-01`);
  const first = makeDate(y, m, 1);
  const lead = weekday(first);
  const count = daysInMonth(y, m);
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => makeDate(y, m, i + 1))];
  while (cells.length % 7) cells.push(null);
  const lastMonth = monthKey(f.end);
  const day = byDate.get(selected);
  const events = day ? day.eventIdx.map((i) => f.events[i]) : [];
  const status = (d?: ForecastDay) => (!d ? null : d.low < 0 ? 'gap' : d.low - d.protected < 0 ? 'protected' : d.lowAvailable < 0 ? 'reserve' : 'ok');
  const tone = { gap: colors.negative, protected: '#FB923C', reserve: colors.warning, ok: 'transparent' } as const;

  return (
    <Screen back title="Cash flow calendar" subtitle="Tap a day to see what moves your money.">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton name="chevron-left" label="Previous month" onPress={() => setMonth(addMonthKey(month, -1))} color={month <= monthKey(today) ? colors.muted : colors.text} />
        <Txt v="heading">{fmt.month(month, true)}</Txt>
        <IconButton name="chevron-right" label="Next month" onPress={() => month < lastMonth && setMonth(addMonthKey(month, 1))} color={month >= lastMonth ? colors.muted : colors.text} />
      </View>
      <Card style={{ marginTop: space.md }} padded={false}>
        <View style={{ padding: space.sm }}>
          <View style={{ flexDirection: 'row' }}>
            {Array.from({ length: 7 }, (_, i) => (
              <Txt key={i} v="caption" c={colors.muted} align="center" style={{ flex: 1, marginBottom: 6 }}>
                {weekdayName(i).slice(0, 2)}
              </Txt>
            ))}
          </View>
          {Array.from({ length: cells.length / 7 }, (_, r) => (
            <View key={r} style={{ flexDirection: 'row' }}>
              {cells.slice(r * 7, r * 7 + 7).map((c, i) => {
                if (!c) return <View key={i} style={{ flex: 1, height: 54 }} />;
                const d = byDate.get(c);
                const st = status(d);
                const past = c < today;
                const sel = c === selected;
                const net = d ? d.inflow - d.outflow : 0;
                return (
                  <Pressable key={i} onPress={() => setSelected(c)} accessibilityRole="button" accessibilityLabel={`${fmt.date(c)}${d ? `, net ${fmt.money(net)}, low ${fmt.money(d.low)}${st && st !== 'ok' ? `, ${st === 'gap' ? 'funding gap' : st === 'protected' ? 'uses savings' : 'below reserve'}` : ''}` : ''}`} style={{ flex: 1, height: 54, padding: 2 }}>
                    <View style={{ flex: 1, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? colors.accentSoft : 'transparent', borderWidth: c === today ? 1 : 0, borderColor: colors.accent, opacity: past ? 0.35 : 1 }}>
                      <Txt v="smallMedium" c={sel ? colors.accent : colors.text}>
                        {Number(c.slice(8))}
                      </Txt>
                      {d && (d.inflow || d.outflow) ? (
                        <Txt v="caption" c={net > 0 ? colors.positive : colors.text2} style={{ fontSize: 9 }} numberOfLines={1}>
                          {net > 0 ? '+' : '−'}
                          {fmt.money(Math.abs(net), { compact: true, cents: false })}
                        </Txt>
                      ) : null}
                      {st && st !== 'ok' ? <View style={{ position: 'absolute', bottom: 3, width: 14, height: 3, borderRadius: 2, backgroundColor: tone[st] }} /> : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.sm }}>
        <Badge tone="warning" label="Below reserve" small />
        <Badge tone="negative" icon="alert-triangle" label="Uses savings" small />
        <Badge tone="negative" label="Funding gap" small />
      </View>

      <Section title={fmt.date(selected, { weekday: true })}>
        {day ? (
          <Card>
            <KeyValue label="Opening" value={fmt.money(day.opening)} />
            <KeyValue label="Lowest point" hint="Payments leave before same-day income arrives" value={fmt.money(day.low)} valueColor={day.low < 0 ? colors.negative : colors.text} />
            <KeyValue label="Closing" value={fmt.money(day.closing)} strong />
            <KeyValue label="Available after reserve and savings" value={fmt.money(day.available)} valueColor={day.available < 0 ? colors.warning : colors.accent2} />
            {events.length ? <Divider style={{ marginVertical: space.sm }} /> : null}
            {events.map((e) => (
              <ListRow key={e.id} dense title={e.label} subtitle={[e.overdue ? 'Overdue' : null, e.estimate ? 'Estimate' : null, e.certainty && e.certainty !== 'confirmed' ? `${e.certainty[0].toUpperCase()}${e.certainty.slice(1)} income` : null, e.kind === 'everyday' ? 'Everyday spending estimate' : null].filter(Boolean).join(' · ') || undefined} value={`${e.liquidDelta > 0 ? '+' : e.liquidDelta < 0 ? '−' : ''}${fmt.money(Math.abs(e.liquidDelta || e.amount))}`} valueColor={e.liquidDelta > 0 ? colors.positive : colors.text} meta={e.liquidDelta === 0 ? 'Moves between your accounts' : undefined} />
            ))}
            {!events.length ? <Txt v="small" c={colors.text2} style={{ marginTop: space.sm }}>Nothing scheduled.</Txt> : null}
          </Card>
        ) : (
          <Txt v="small" c={colors.text2}>
            {selected < today ? 'Past days are shown in Activity.' : 'Outside the forecast period.'}
          </Txt>
        )}
      </Section>
      <Txt v="caption" c={colors.muted} style={{ marginTop: space.lg }}>
        {data.prefs.forecastMode === 'base' ? 'Base' : data.prefs.forecastMode === 'conservative' ? 'Conservative' : 'Optimistic'} forecast. Change it on the Forecast tab.
      </Txt>
    </Screen>
  );
}
