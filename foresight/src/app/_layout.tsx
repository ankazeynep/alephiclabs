import React, { useEffect } from 'react';
import { AppState, Platform, View } from 'react-native';
import { Stack, ThemeProvider, DarkTheme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useApp } from '../state/store';
import { colors } from '../theme/tokens';
import { Button, Txt } from '../ui/core';

SplashScreen.preventAutoHideAsync().catch(() => {});
SystemUI.setBackgroundColorAsync(colors.bg).catch(() => {});

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: colors.bg, card: colors.bg, text: colors.text, border: colors.hairline, primary: colors.accent } };

const MODALS = [
  'accounts/edit',
  'transactions/edit',
  'income/edit',
  'recurring/edit',
  'debts/edit',
  'goals/edit',
  'assets/edit',
  'budgets/edit',
  'balance',
  'quick-add',
];

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  const status = useApp((s) => s.status);
  const error = useApp((s) => s.error);

  useEffect(() => {
    useApp.getState().hydrate();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') useApp.getState().refreshToday();
    });
    return () => sub.remove();
  }, []);

  const ready = (fontsLoaded || !!fontError) && status !== 'loading';
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  return (
    <SafeAreaProvider>
      <ThemeProvider value={theme}>
        <StatusBar style="light" />
        {status === 'error' ? (
          <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center', padding: 24 }}>
            <Txt v="heading">Your data could not be opened</Txt>
            <Txt v="small" c={colors.text2} style={{ marginTop: 8 }}>
              {error}
            </Txt>
            <Button title="Try again" onPress={() => useApp.getState().hydrate()} style={{ marginTop: 20 }} />
          </View>
        ) : (
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: Platform.OS === 'android' ? 'fade_from_bottom' : 'default' }}>
            <Stack.Screen name="index" options={{ animation: 'none' }} />
            <Stack.Screen name="onboarding/index" options={{ animation: 'fade', gestureEnabled: false }} />
            <Stack.Screen name="(tabs)" options={{ animation: 'fade', gestureEnabled: false }} />
            {MODALS.map((name) => (
              <Stack.Screen key={name} name={name} options={{ presentation: 'modal', contentStyle: { backgroundColor: colors.bg2 } }} />
            ))}
          </Stack>
        )}
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
