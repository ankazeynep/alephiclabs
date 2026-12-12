/** Obsidian Glass design tokens. Everything visual reads from here. */
export const colors = {
  bg: '#090B10',
  bg2: '#11151D',
  elevated: '#191E28',
  elevated2: '#202633',
  accent: '#B4A7FA',
  accentSoft: 'rgba(180,167,250,0.14)',
  accentStrong: '#C9BFFF',
  accent2: '#81D8D0',
  accent2Soft: 'rgba(129,216,208,0.14)',
  text: '#F5F5F7',
  text2: '#9299A8',
  muted: '#626B7A',
  positive: '#4ADE80',
  positiveSoft: 'rgba(74,222,128,0.13)',
  negative: '#FB7185',
  negativeSoft: 'rgba(251,113,133,0.13)',
  warning: '#FBBF24',
  warningSoft: 'rgba(251,191,36,0.13)',
  info: '#7DA6FF',
  infoSoft: 'rgba(125,166,255,0.13)',
  glassBorder: 'rgba(255,255,255,0.08)',
  glassHighlight: 'rgba(255,255,255,0.05)',
  glassFill: 'rgba(25,30,40,0.62)',
  hairline: 'rgba(255,255,255,0.06)',
  overlay: 'rgba(5,6,9,0.72)',
  /** Chart palette: neutral first, accents for emphasis. */
  chart: ['#B4A7FA', '#81D8D0', '#7DA6FF', '#F0A7C9', '#FBBF24', '#9AE6B4', '#C4B5A0', '#8C93A3'],
};

export const gradients = {
  hero: ['#2A2550', '#161A2E', '#0F1219'] as const,
  forecast: ['#1A2238', '#121725', '#0E1118'] as const,
  simulator: ['#2B2552', '#1A1D33', '#11141D'] as const,
  screen: ['#0E1118', '#090B10'] as const,
};

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 };
export const radius = { sm: 8, md: 12, lg: 16, xl: 20, pill: 999 };
export const hitSlop = { top: 10, bottom: 10, left: 10, right: 10 };
export const MIN_TOUCH = 44;
