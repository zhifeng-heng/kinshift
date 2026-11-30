import { useColorScheme } from 'react-native';

import type { ShiftColor, ThemePreference } from '@/domain/types';

/**
 * Design tokens from the Kinshift mood board ("calm clinical warmth").
 * Every text/background pair below meets WCAG AA (4.5:1) in its own theme.
 */
export interface Palette {
  scheme: 'light' | 'dark';
  ground: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  inkSoft: string;
  muted: string;
  line: string;
  primary: string;
  primaryPressed: string;
  onPrimary: string;
  primaryWash: string;
  onPrimaryWash: string;
  danger: string;
  onDanger: string;
  hero: string;
  onHero: string;
  onHeroSoft: string;
  heroChip: string;
  toast: string;
  onToast: string;
  shift: Record<ShiftColor, { bg: string; fg: string }>;
}

const light: Palette = {
  scheme: 'light',
  ground: '#F5F7F4',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF2EF',
  ink: '#13232B',
  inkSoft: '#3B4C52',
  muted: '#55666B',
  line: '#DFE5E2',
  primary: '#0E6E6A',
  primaryPressed: '#0A5250',
  onPrimary: '#FFFFFF',
  primaryWash: '#E3F1EF',
  onPrimaryWash: '#0A5250',
  danger: '#B3261E',
  onDanger: '#FFFFFF',
  hero: '#26336E',
  onHero: '#EEF0FB',
  onHeroSoft: '#D5DAF6',
  heroChip: '#3A4A92',
  toast: '#13232B',
  onToast: '#F5F7F4',
  shift: {
    day: { bg: '#FFF1CC', fg: '#7A4A00' },
    evening: { bg: '#FFE2D6', fg: '#8C2F12' },
    night: { bg: '#E2E6FA', fg: '#26336E' },
    off: { bg: '#DDF3E6', fg: '#1D5E3C' },
    leave: { bg: '#EEE6FB', fg: '#55308F' },
    training: { bg: '#E8EEF1', fg: '#36505C' },
    teal: { bg: '#D7EEEB', fg: '#0A5250' },
    rose: { bg: '#FBE3EA', fg: '#8A2346' },
  },
};

const dark: Palette = {
  scheme: 'dark',
  ground: '#0D1519',
  surface: '#16222A',
  surfaceAlt: '#1C2A33',
  ink: '#EAF0F0',
  inkSoft: '#C9D4D6',
  muted: '#A9B6BA',
  line: '#26343B',
  primary: '#4FC3B5',
  primaryPressed: '#3AA99C',
  onPrimary: '#0D1519',
  primaryWash: '#173B38',
  onPrimaryWash: '#A8E3DB',
  danger: '#F2B8B5',
  onDanger: '#601410',
  hero: '#232D5C',
  onHero: '#EEF0FB',
  onHeroSoft: '#C3CAF2',
  heroChip: '#34407A',
  toast: '#EAF0F0',
  onToast: '#0D1519',
  shift: {
    day: { bg: '#4A3A1E', fg: '#F6D58E' },
    evening: { bg: '#4A2A20', fg: '#F3B39C' },
    night: { bg: '#2A2F4A', fg: '#C3CAF2' },
    off: { bg: '#1E3A2C', fg: '#9CD9B5' },
    leave: { bg: '#36294D', fg: '#D3C2F2' },
    training: { bg: '#24313A', fg: '#B9C7CB' },
    teal: { bg: '#173B38', fg: '#A8E3DB' },
    rose: { bg: '#45212D', fg: '#F2B3C6' },
  },
};

export const palettes = { light, dark };

export function resolveScheme(pref: ThemePreference, system: 'light' | 'dark' | null | undefined): 'light' | 'dark' {
  if (pref === 'light' || pref === 'dark') return pref;
  return system === 'dark' ? 'dark' : 'light';
}

export function usePalette(pref: ThemePreference): Palette {
  const system = useColorScheme();
  return palettes[resolveScheme(pref, system === 'dark' ? 'dark' : 'light')];
}

export const fonts = {
  display: 'PlusJakartaSans_800ExtraBold',
  heading: 'PlusJakartaSans_700Bold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodyStrong: 'Inter_600SemiBold',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 };
/** Minimum touch target in points (Apple HIG 44, Material 48 dp ≈ 44 pt + margin). */
export const MIN_TOUCH = 48;
