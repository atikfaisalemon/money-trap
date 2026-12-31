import React, { createContext, useContext, useMemo, useState, useCallback } from 'react';
import { useColorScheme } from 'react-native';
import {
  darkGlassTheme,
  lightGlassTheme,
  type GlassTheme,
  type GlassThemeMode,
  type ResolvedThemeMode,
} from './tokens';

interface GlassThemeContextValue {
  mode: GlassThemeMode;
  resolvedMode: ResolvedThemeMode;
  isDark: boolean;
  theme: GlassTheme;
  setMode: (mode: GlassThemeMode) => void;
  toggleTheme: () => void;
}

const GlassThemeContext = createContext<GlassThemeContextValue | null>(null);

interface GlassThemeProviderProps {
  children: React.ReactNode;
  initialMode?: GlassThemeMode;
}

export function GlassThemeProvider({
  children,
  initialMode = 'system',
}: GlassThemeProviderProps) {
  const systemScheme = useColorScheme();
  const [mode, setMode] = useState<GlassThemeMode>(initialMode);

  const resolvedMode: ResolvedThemeMode = useMemo(() => {
    if (mode === 'system') {
      return systemScheme === 'light' ? 'light' : 'dark';
    }
    return mode;
  }, [mode, systemScheme]);

  const theme = resolvedMode === 'dark' ? darkGlassTheme : lightGlassTheme;

  const toggleTheme = useCallback(() => {
    setMode((prev) => {
      const current = prev === 'system' ? resolvedMode : prev;
      return current === 'dark' ? 'light' : 'dark';
    });
  }, [resolvedMode]);

  const value = useMemo<GlassThemeContextValue>(
    () => ({
      mode,
      resolvedMode,
      isDark: resolvedMode === 'dark',
      theme,
      setMode,
      toggleTheme,
    }),
    [mode, resolvedMode, theme, toggleTheme]
  );

  return (
    <GlassThemeContext.Provider value={value}>
      {children}
    </GlassThemeContext.Provider>
  );
}

export function useGlassTheme(): GlassThemeContextValue {
  const ctx = useContext(GlassThemeContext);
  if (!ctx) {
    throw new Error('useGlassTheme must be used within a GlassThemeProvider');
  }
  return ctx;
}
