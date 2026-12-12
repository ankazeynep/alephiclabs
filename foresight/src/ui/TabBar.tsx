import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/tokens';
import { Txt } from './core';
import { haptic } from '../lib/haptics';
import { useApp } from '../state/store';

export const TAB_BAR_HEIGHT = 62;

const TABS: Record<string, { label: string; icon: React.ComponentProps<typeof Feather>['name'] }> = {
  index: { label: 'Home', icon: 'home' },
  activity: { label: 'Activity', icon: 'list' },
  forecast: { label: 'Forecast', icon: 'trending-up' },
  simulator: { label: 'Simulator', icon: 'zap' },
  plan: { label: 'Plan', icon: 'target' },
};

/** Persistent bottom navigation. The Simulator, the core differentiator, gets a subtle accent ring. */
export function TabBar({ state, navigation }: { state: { index: number; routes: { key: string; name: string }[] }; navigation: any }) {
  const insets = useSafeAreaInsets();
  const reduce = useApp((s) => s.data?.prefs.reduceTransparency ?? false);
  const blur = Platform.OS === 'ios' && !reduce;
  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {blur ? <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} /> : null}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: blur ? 'rgba(9,11,16,0.72)' : 'rgba(13,16,22,0.98)' }]} />
      <View style={styles.border} />
      <View style={styles.row} accessibilityRole="tablist">
        {state.routes.map((route, i) => {
          const cfg = TABS[route.name];
          if (!cfg) return null;
          const focused = state.index === i;
          const isSim = route.name === 'simulator';
          const color = focused ? (isSim ? colors.accentStrong : colors.text) : colors.muted;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={cfg.label}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) {
                  haptic('selection');
                  navigation.navigate(route.name);
                }
              }}
              style={styles.item}
            >
              {isSim ? (
                <View style={[styles.simRing, focused && styles.simRingActive]}>
                  <Feather name={cfg.icon} size={19} color={focused ? colors.accentStrong : colors.accent} />
                </View>
              ) : (
                <Feather name={cfg.icon} size={21} color={color} />
              )}
              <Txt v="caption" c={isSim && !focused ? colors.accent : color} style={{ marginTop: isSim ? 2 : 4, fontSize: 10.5 }}>
                {cfg.label}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  border: { position: 'absolute', top: 0, left: 0, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.09)' },
  row: { flexDirection: 'row', height: TAB_BAR_HEIGHT, alignItems: 'center' },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  simRing: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(180,167,250,0.35)', backgroundColor: 'rgba(180,167,250,0.08)' },
  simRingActive: { backgroundColor: 'rgba(180,167,250,0.2)', borderColor: 'rgba(180,167,250,0.7)' },
});
