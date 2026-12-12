import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Screen } from '../ui/Screen';
import { Card, Glass, Icon, Note, Txt } from '../ui/core';
import { HealthBadge } from '../ui/finance';
import { colors, gradients, space } from '../theme/tokens';
import { useHealth } from '../state/derived';
import { BRAND } from '../config/brand';

export default function Health() {
  const h = useHealth();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Screen back eyebrow="Insight" title="Financial health" subtitle="Eight areas, each judged on its own. There is no single score.">
      <Glass gradient={gradients.hero}>
        <Txt v="body">{h.summary}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.md }}>
          {(['strong', 'stable', 'attention', 'at_risk', 'insufficient'] as const).filter((k) => h.counts[k]).map((k) => (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <HealthBadge status={k} small />
              <Txt v="caption" c={colors.text2}>× {h.counts[k]}</Txt>
            </View>
          ))}
        </View>
      </Glass>
      {h.dimensions.map((d) => (
        <Card key={d.key} style={{ marginTop: space.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <Txt v="section">{d.title}</Txt>
              <Txt v="bodyMedium" style={{ marginTop: 4 }}>
                {d.headline}
              </Txt>
            </View>
            <HealthBadge status={d.status} small />
          </View>
          {d.metric ? <Txt v="num" c={colors.accent} style={{ marginTop: 6 }}>{d.metric}</Txt> : null}
          <Txt v="small" c={colors.text2} style={{ marginTop: 6 }}>
            {d.explanation}
          </Txt>
          <Pressable onPress={() => setOpen(open === d.key ? null : d.key)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: space.sm }}>
            <Txt v="caption" c={colors.accent}>{open === d.key ? 'Hide method' : 'How this is decided'}</Txt>
            <Icon name={open === d.key ? 'chevron-up' : 'chevron-down'} size={13} color={colors.accent} />
          </Pressable>
          {open === d.key ? <Txt v="caption" c={colors.muted} style={{ marginTop: 4 }}>{d.method}</Txt> : null}
        </Card>
      ))}
      <Note style={{ marginTop: space.lg }}>{BRAND.disclaimer}</Note>
    </Screen>
  );
}
