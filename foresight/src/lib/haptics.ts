import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { useApp } from '../state/store';

type Kind = 'light' | 'medium' | 'selection' | 'success' | 'warning' | 'error';

/** Tasteful haptic feedback for meaningful actions; respects the user's setting. */
export function haptic(kind: Kind = 'light') {
  if (Platform.OS === 'web') return;
  const enabled = useApp.getState().data?.prefs.haptics ?? true;
  if (!enabled) return;
  try {
    if (kind === 'selection') Haptics.selectionAsync();
    else if (kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else if (kind === 'warning') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    else if (kind === 'error') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    else Haptics.impactAsync(kind === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // haptics unavailable
  }
}
