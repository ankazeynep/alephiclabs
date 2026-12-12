import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Backdrop } from '../../ui/Screen';
import { Button, Glass, Icon, IconName, Txt } from '../../ui/core';
import { Logo } from '../../ui/Logo';
import { colors, gradients, radius, space } from '../../theme/tokens';
import { BRAND } from '../../config/brand';
import { useApp } from '../../state/store';
import { haptic } from '../../lib/haptics';

const SLIDES: { icon: IconName; eyebrow: string; title: string; body: string; points: string[] }[] = [
  {
    icon: 'trending-up',
    eyebrow: 'Forecast',
    title: 'See your money days and months ahead',
    body: 'Foresight projects your balance day by day from your income, bills, debts and savings plans, so a tight week shows up before it arrives.',
    points: ['Daily and monthly cash flow', 'Mid-month shortfalls, even when the month ends positive', 'Confirmed and expected income kept apart'],
  },
  {
    icon: 'zap',
    eyebrow: 'Simulator',
    title: 'Know if you can afford it before you buy',
    body: 'Test a purchase paid upfront, in installments or financed. See its effect on your reserve, goals and future balance, with a clear verdict and the reasons behind it.',
    points: ['Comfortable, Affordable, Stretch, High risk or Not affordable', 'Maximum affordable price and earliest safe date', 'Compare payment strategies side by side'],
  },
  {
    icon: 'shield',
    eyebrow: 'Private by design',
    title: 'Your data stays on this device',
    body: BRAND.storageNotice,
    points: ['No bank connections or sign-in', 'Export a full backup at any time', 'Demo data is kept separate from your own'],
  },
];

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState<'demo' | 'personal' | null>(null);
  const hasPersonal = useApp((s) => s.hasPersonal);
  const last = step === SLIDES.length;

  const start = async (kind: 'demo' | 'personal') => {
    setBusy(kind);
    haptic('success');
    try {
      if (kind === 'demo') await useApp.getState().startDemo();
      else await useApp.getState().startPersonal();
      const d = useApp.getState().data;
      router.replace(kind === 'personal' && !d?.prefs.setupComplete ? '/onboarding/setup' : '/(tabs)');
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Backdrop />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + space.xxl, paddingBottom: insets.bottom + space.xl, paddingHorizontal: space.xl, flexGrow: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Logo size={40} />
          <View>
            <Txt v="heading">{BRAND.name}</Txt>
            <Txt v="caption" c={colors.text2}>
              {BRAND.shortTagline}
            </Txt>
          </View>
        </View>

        {!last ? (
          <View style={{ flex: 1, marginTop: space.xxxl }}>
            {step === 0 ? (
              <Txt v="title" style={{ marginBottom: space.xl }}>
                {BRAND.tagline}
              </Txt>
            ) : null}
            <Glass gradient={step === 1 ? gradients.simulator : gradients.hero} style={{ marginBottom: space.lg }}>
              <View style={styles.iconWrap}>
                <Icon name={SLIDES[step].icon} size={22} color={colors.accent} />
              </View>
              <Txt v="label" c={colors.accent} style={{ marginTop: space.lg }}>
                {SLIDES[step].eyebrow}
              </Txt>
              <Txt v="heading" style={{ marginTop: 6 }}>
                {SLIDES[step].title}
              </Txt>
              <Txt v="body" c={colors.text2} style={{ marginTop: space.sm }}>
                {SLIDES[step].body}
              </Txt>
              <View style={{ marginTop: space.lg, gap: 10 }}>
                {SLIDES[step].points.map((p) => (
                  <View key={p} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                    <Icon name="check" size={15} color={colors.accent2} style={{ marginTop: 3 }} />
                    <Txt v="small" style={{ flex: 1 }}>
                      {p}
                    </Txt>
                  </View>
                ))}
              </View>
            </Glass>
            <View style={styles.dots} accessibilityLabel={`Step ${step + 1} of ${SLIDES.length + 1}`}>
              {[...SLIDES, null].map((_, i) => (
                <View key={i} style={[styles.dot, i === step && { backgroundColor: colors.accent, width: 18 }]} />
              ))}
            </View>
            <View style={{ flex: 1 }} />
            <Button title="Continue" onPress={() => setStep(step + 1)} icon="arrow-right" />
            <Button title="Skip" variant="ghost" onPress={() => setStep(SLIDES.length)} style={{ marginTop: space.sm }} />
          </View>
        ) : (
          <View style={{ flex: 1, marginTop: space.xxxl }}>
            <Txt v="title">How would you like to start?</Txt>
            <Txt v="body" c={colors.text2} style={{ marginTop: space.sm }}>
              You can switch between the demo and your own plan at any time in Settings. They never mix.
            </Txt>

            <Glass gradient={gradients.simulator} style={{ marginTop: space.xxl }} onPress={() => start('demo')} accessibilityLabel="Explore with demo data">
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <View style={styles.iconWrap}>
                  <Icon name="play-circle" size={22} color={colors.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Txt v="section">Explore with demo data</Txt>
                  <Txt v="small" c={colors.text2} style={{ marginTop: 2 }}>
                    A complete fictional household with accounts, bills, debts, goals and saved simulations.
                  </Txt>
                </View>
                <Icon name="chevron-right" color={colors.text2} />
              </View>
            </Glass>

            <Glass style={{ marginTop: space.md }} onPress={() => start('personal')} accessibilityLabel="Start with my own finances">
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <View style={[styles.iconWrap, { backgroundColor: colors.accent2Soft }]}>
                  <Icon name="user" size={22} color={colors.accent2} />
                </View>
                <View style={{ flex: 1 }}>
                  <Txt v="section">{hasPersonal ? 'Continue with my own finances' : 'Start with my own finances'}</Txt>
                  <Txt v="small" c={colors.text2} style={{ marginTop: 2 }}>
                    {hasPersonal ? 'Open the plan you already set up on this device.' : 'A short guided setup: accounts, income, bills and your safety reserve.'}
                  </Txt>
                </View>
                <Icon name="chevron-right" color={colors.text2} />
              </View>
            </Glass>

            {busy ? (
              <Txt v="small" c={colors.text2} style={{ marginTop: space.lg }} align="center">
                Preparing…
              </Txt>
            ) : null}
            <View style={{ flex: 1 }} />
            <Txt v="caption" c={colors.muted} style={{ marginTop: space.xxl }}>
              {BRAND.disclaimer}
            </Txt>
            <Button title="Back" variant="ghost" onPress={() => setStep(SLIDES.length - 1)} style={{ marginTop: space.md }} />
          </View>
        )}
      </ScrollView>
      <LinearGradient colors={['rgba(9,11,16,0)', colors.bg]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: insets.bottom + 8 }} pointerEvents="none" />
    </View>
  );
}

const styles = StyleSheet.create({
  iconWrap: { width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center', marginTop: space.sm, marginBottom: space.xl },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.18)' },
});
