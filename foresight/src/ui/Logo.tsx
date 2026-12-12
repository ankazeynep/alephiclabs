import React from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

/** Placeholder mark: a horizon arc with a rising forecast line. Swap with final brand art. */
export function Logo({ size = 56 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityLabel="Foresight logo">
      <Defs>
        <LinearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#C9BFFF" />
          <Stop offset="1" stopColor="#81D8D0" />
        </LinearGradient>
      </Defs>
      <Circle cx="32" cy="32" r="30" fill="#141824" stroke="rgba(255,255,255,0.08)" />
      <Path d="M12 40 C 20 40, 24 30, 31 31 S 42 22, 52 18" stroke="url(#lg)" strokeWidth="4" fill="none" strokeLinecap="round" />
      <Path d="M12 46 H52" stroke="rgba(255,255,255,0.18)" strokeWidth="2" strokeLinecap="round" />
      <Circle cx="52" cy="18" r="4" fill="#81D8D0" />
    </Svg>
  );
}
