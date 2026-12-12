import { Platform, TextStyle } from 'react-native';

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

/** System fallbacks are used automatically if Inter has not loaded. */
export const fallback = Platform.select({ ios: 'System', android: 'sans-serif', default: 'System' });

const tab: TextStyle = { fontVariant: ['tabular-nums'] };

export const type = {
  display: { fontFamily: fonts.semibold, fontSize: 40, lineHeight: 46, letterSpacing: -1.2, ...tab } as TextStyle,
  hero: { fontFamily: fonts.semibold, fontSize: 34, lineHeight: 40, letterSpacing: -0.9, ...tab } as TextStyle,
  title: { fontFamily: fonts.semibold, fontSize: 28, lineHeight: 34, letterSpacing: -0.6 } as TextStyle,
  heading: { fontFamily: fonts.semibold, fontSize: 19, lineHeight: 25, letterSpacing: -0.3 } as TextStyle,
  section: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, letterSpacing: -0.1 } as TextStyle,
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21 } as TextStyle,
  bodyMedium: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 21 } as TextStyle,
  small: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 } as TextStyle,
  smallMedium: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 } as TextStyle,
  caption: { fontFamily: fonts.medium, fontSize: 11.5, lineHeight: 15, letterSpacing: 0.3 } as TextStyle,
  label: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, letterSpacing: 0.8, textTransform: 'uppercase' } as TextStyle,
  amountL: { fontFamily: fonts.semibold, fontSize: 24, lineHeight: 30, letterSpacing: -0.5, ...tab } as TextStyle,
  amountM: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.2, ...tab } as TextStyle,
  amountS: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, ...tab } as TextStyle,
  num: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, ...tab } as TextStyle,
};

export type TypeVariant = keyof typeof type;
