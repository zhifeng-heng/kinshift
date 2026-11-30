import { createContext, useContext, type ReactNode } from 'react';

import { palettes, usePalette, type Palette } from './theme';
import type { ThemePreference } from '@/domain/types';

const PaletteContext = createContext<Palette>(palettes.light);

export function ThemeProvider({ preference, children }: { preference: ThemePreference; children: ReactNode }) {
  const palette = usePalette(preference);
  return <PaletteContext.Provider value={palette}>{children}</PaletteContext.Provider>;
}

export function useTheme(): Palette {
  return useContext(PaletteContext);
}
