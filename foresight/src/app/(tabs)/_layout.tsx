import React from 'react';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { TabBar } from '../../ui/TabBar';
import { useApp } from '../../state/store';
import { colors } from '../../theme/tokens';

export default function TabsLayout() {
  const hasData = useApp((s) => !!s.data);
  if (!hasData) return <Redirect href="/onboarding" />;
  return (
    <Tabs tabBar={(p) => <TabBar {...(p as any)} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } } as any}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="activity" />
      <Tabs.Screen name="forecast" />
      <Tabs.Screen name="simulator" />
      <Tabs.Screen name="plan" />
    </Tabs>
  );
}
