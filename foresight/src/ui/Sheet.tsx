import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, space } from '../theme/tokens';
import { Txt, IconButton } from './core';

/** Bottom sheet built on the native Modal (slides up, dismisses on backdrop tap or back gesture). */
export function Sheet({ visible, onClose, title, children, scroll = true, footer }: { visible: boolean; onClose: () => void; title?: string; children: React.ReactNode; scroll?: boolean; footer?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + space.md }]} accessibilityViewIsModal>
          <View style={styles.grabber} />
          {title ? (
            <View style={styles.head}>
              <Txt v="heading" style={{ flex: 1 }} accessibilityRole="header">
                {title}
              </Txt>
              <IconButton name="x" label="Close" onPress={onClose} color={colors.text2} />
            </View>
          ) : null}
          {scroll ? (
            <ScrollView style={{ maxHeight: 520 }} contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.md }} keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
          ) : (
            <View style={{ paddingHorizontal: space.xl }}>{children}</View>
          )}
          {footer ? <View style={{ paddingHorizontal: space.xl, paddingTop: space.sm }}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay },
  sheet: { backgroundColor: colors.bg2, borderTopLeftRadius: radius.xl + 4, borderTopRightRadius: radius.xl + 4, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.glassBorder, paddingTop: space.sm },
  grabber: { alignSelf: 'center', width: 38, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.18)', marginBottom: space.sm },
  head: { flexDirection: 'row', alignItems: 'center', paddingLeft: space.xl, paddingRight: space.sm, marginBottom: space.sm },
});
