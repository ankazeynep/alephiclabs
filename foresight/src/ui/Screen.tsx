import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { colors, space, hitSlop } from '../theme/tokens';
import { Txt } from './core';
import { TAB_BAR_HEIGHT } from './TabBar';

export function Backdrop() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]} />
      <LinearGradient colors={['rgba(180,167,250,0.10)', 'rgba(129,216,208,0.03)', 'rgba(9,11,16,0)']} start={{ x: 0.1, y: 0 }} end={{ x: 0.7, y: 0.6 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 420 }} />
    </View>
  );
}

export interface ScreenProps {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  back?: boolean;
  right?: React.ReactNode;
  children: React.ReactNode;
  scroll?: boolean;
  /** Screen sits inside the tab navigator (adds bottom padding for the tab bar). */
  tab?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  footer?: React.ReactNode;
  onRefresh?: () => void;
  headerExtra?: React.ReactNode;
}

export function Screen({ title, subtitle, eyebrow, back, right, children, scroll = true, tab, contentStyle, footer, headerExtra }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const bottomPad = (tab ? TAB_BAR_HEIGHT + insets.bottom : insets.bottom) + space.xxxl;
  const header = (
    <View style={{ paddingTop: insets.top + space.sm, paddingHorizontal: space.xl }}>
      <View style={styles.topBar}>
        {back ? (
          <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={hitSlop} accessibilityRole="button" accessibilityLabel="Back" style={styles.back}>
            <Feather name="chevron-left" size={24} color={colors.text} />
          </Pressable>
        ) : (
          <View />
        )}
        <View style={styles.right}>{right}</View>
      </View>
      {eyebrow ? (
        <Txt v="label" c={colors.text2} style={{ marginTop: back ? space.xs : 0 }}>
          {eyebrow}
        </Txt>
      ) : null}
      {title ? (
        <Txt v="title" accessibilityRole="header" style={{ marginTop: eyebrow ? 4 : back ? space.xs : 0 }}>
          {title}
        </Txt>
      ) : null}
      {subtitle ? (
        <Txt v="small" c={colors.text2} style={{ marginTop: 4 }}>
          {subtitle}
        </Txt>
      ) : null}
      {headerExtra}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Backdrop />
      {scroll ? (
        <ScrollView contentContainerStyle={{ paddingBottom: bottomPad }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {header}
          <View style={[{ paddingHorizontal: space.xl, paddingTop: space.lg }, contentStyle]}>{children}</View>
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>
          {header}
          <View style={[{ flex: 1, paddingHorizontal: space.xl, paddingTop: space.lg }, contentStyle]}>{children}</View>
        </View>
      )}
      {footer ? <View style={[styles.footer, { paddingBottom: insets.bottom + space.md }]}>{footer}</View> : null}
    </View>
  );
}

/** Header + scroll body for modal forms (Cancel · Title · Save). */
export function FormScreen({ title, onCancel, onSave, saveLabel = 'Save', saveDisabled, children, footer }: { title: string; onCancel?: () => void; onSave?: () => void; saveLabel?: string; saveDisabled?: boolean; children: React.ReactNode; footer?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const top = Platform.OS === 'ios' ? space.md : insets.top + space.sm;
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg2 }}>
      <View style={[styles.formHeader, { paddingTop: top }]}>
        <Pressable onPress={onCancel ?? (() => router.back())} hitSlop={hitSlop} accessibilityRole="button" style={{ minWidth: 64 }}>
          <Txt v="bodyMedium" c={colors.text2}>
            Cancel
          </Txt>
        </Pressable>
        <Txt v="section" numberOfLines={1} style={{ flex: 1, textAlign: 'center' }} accessibilityRole="header">
          {title}
        </Txt>
        <Pressable onPress={saveDisabled ? undefined : onSave} hitSlop={hitSlop} accessibilityRole="button" accessibilityState={{ disabled: !!saveDisabled }} style={{ minWidth: 64, alignItems: 'flex-end' }}>
          {onSave ? (
            <Txt v="bodyMedium" c={saveDisabled ? colors.muted : colors.accent} style={{ fontFamily: 'Inter_600SemiBold' }}>
              {saveLabel}
            </Txt>
          ) : null}
        </Pressable>
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: space.xl, paddingBottom: insets.bottom + 120 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
        {footer ? <View style={[styles.footer, { paddingBottom: insets.bottom + space.md }]}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  back: { width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' },
  right: { flexDirection: 'row', alignItems: 'center', gap: 4, marginRight: -8 },
  footer: { paddingHorizontal: space.xl, paddingTop: space.md, backgroundColor: 'rgba(9,11,16,0.94)', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.hairline },
  formHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.xl, paddingBottom: space.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.hairline, gap: space.sm },
});
