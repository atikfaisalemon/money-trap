import { Platform, type ViewStyle } from 'react-native';

export type GlassThemeMode = 'system' | 'dark' | 'light';
export type ResolvedThemeMode = 'dark' | 'light';

export interface GlassColors {
  // Ambient background gradient stops (exact original palette)
  ambientGradient: readonly [string, string, string];
  orbPrimary: string;
  orbSecondary: string;
  orbAccent: string;

  // Crystal-clear glass surface fills (transparent glass, not opaque plastic)
  glassFill: string;
  glassFillElevated: string;
  glassFillSubtle: string;
  glassFillPressed: string;
  glassFillInput: string;
  glassFillTabBar: string;
  glassFillActivePill: string;
  glassFillSegmentedTrack: string;
  glassFillSegmentedThumb: string;

  // 3D directional glass rim lighting & glossy specular sheen
  specularBorder: string;
  specularBorderStrong: string;
  specularBorderSubtle: string;
  glassRimTop: string;
  glassRimSide: string;
  glassRimBottom: string;
  specularTopEdge: string;
  specularSheen: readonly [string, string, string, string];
  specularSheenSubtle: readonly [string, string, string, string];

  // Standard Apple HIG semantic colors
  accent: string;
  accentSoft: string;
  accentBorder: string;
  emerald: string;
  emeraldSoft: string;
  emeraldBorder: string;
  teal: string;
  tealSoft: string;
  danger: string;
  dangerSoft: string;
  dangerBorder: string;
  warning: string;
  warningSoft: string;
  warningBorder: string;
  whatsapp: string;
  whatsappSoft: string;
  whatsappBorder: string;

  // Typography
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  textOnAccent: string;
  placeholder: string;

  // Overlays & shadows
  backdropTint: string;
  shadowColor: string;
  divider: string;
  avatarBg: string;
  avatarText: string;
}

export interface GlassBlurTokens {
  subtle: number;
  regular: number;
  prominent: number;
  chrome: number;
  modalBackdrop: number;
}

export interface GlassShadowTokens {
  subtle: ViewStyle;
  card: ViewStyle;
  elevated: ViewStyle;
  floating: ViewStyle;
  pill: ViewStyle;
  modal: ViewStyle;
}

export interface GlassTheme {
  mode: ResolvedThemeMode;
  isDark: boolean;
  blurTint: 'dark' | 'light';
  colors: GlassColors;
  blur: GlassBlurTokens;
  shadows: GlassShadowTokens;
  spacing: typeof spacing;
  radii: typeof radii;
  typography: typeof typography;
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  sm: 12,
  md: 18,
  lg: 24,
  xl: 28,
  pill: 9999,
} as const;

export const typography = {
  largeTitle: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '700' as const,
    letterSpacing: -0.7,
  },
  heroAmount: {
    fontSize: 38,
    lineHeight: 44,
    fontWeight: '700' as const,
    letterSpacing: -1.0,
    fontVariant: ['tabular-nums' as const],
  },
  title1: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700' as const,
    letterSpacing: -0.45,
  },
  title2: {
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '600' as const,
    letterSpacing: -0.35,
  },
  headline: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600' as const,
    letterSpacing: -0.25,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '400' as const,
    letterSpacing: -0.15,
  },
  callout: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '500' as const,
    letterSpacing: -0.1,
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500' as const,
    letterSpacing: 0,
  },
  micro: {
    fontSize: 10,
    lineHeight: 13,
    fontWeight: '600' as const,
    letterSpacing: 0.15,
  },
} as const;

const isAndroid = Platform.OS === 'android';

function buildShadows(isDark: boolean, shadowColor: string): GlassShadowTokens {
  if (isAndroid) {
    // Opaque/near-opaque Android Material surfaces render clean native elevation shadows
    return {
      subtle: { elevation: isDark ? 0 : 1 },
      card: { elevation: isDark ? 2 : 3, shadowColor },
      elevated: { elevation: isDark ? 4 : 6, shadowColor },
      floating: { elevation: isDark ? 8 : 10, shadowColor },
      pill: { elevation: isDark ? 1 : 2, shadowColor },
      modal: { elevation: 14, shadowColor },
    };
  }

  return {
    subtle: {
      shadowColor,
      shadowOffset: { width: 0, height: isDark ? 6 : 4 },
      shadowOpacity: isDark ? 0.24 : 0.06,
      shadowRadius: isDark ? 14 : 12,
    },
    card: {
      shadowColor,
      shadowOffset: { width: 0, height: isDark ? 10 : 8 },
      shadowOpacity: isDark ? 0.34 : 0.1,
      shadowRadius: isDark ? 22 : 18,
    },
    elevated: {
      shadowColor,
      shadowOffset: { width: 0, height: isDark ? 12 : 10 },
      shadowOpacity: isDark ? 0.4 : 0.12,
      shadowRadius: isDark ? 26 : 22,
    },
    floating: {
      shadowColor,
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: isDark ? 0.44 : 0.14,
      shadowRadius: 24,
    },
    pill: {
      shadowColor,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: isDark ? 0.28 : 0.1,
      shadowRadius: 14,
    },
    modal: {
      shadowColor,
      shadowOffset: { width: 0, height: 14 },
      shadowOpacity: isDark ? 0.45 : 0.16,
      shadowRadius: 28,
    },
  };
}

/**
 * Apple Obsidian / Titanium Liquid Glass (Dark Mode)
 * Pure crystal-white translucent glass tints over the original deep dark backdrop.
 */
export const darkGlassTheme: GlassTheme = {
  mode: 'dark',
  isDark: true,
  blurTint: 'dark',
  colors: {
    ambientGradient: ['#06080B', '#090D13', '#06080B'] as const,
    orbPrimary: 'rgba(66, 88, 112, 0.54)',
    orbSecondary: 'rgba(34, 48, 64, 0.28)',
    orbAccent: 'rgba(18, 26, 36, 0.12)',

    // Crystal-clear glass tints on iOS; deep rich obsidian-slate surfaces on Android
    glassFill: isAndroid
      ? 'rgba(20, 26, 37, 0.95)'
      : 'rgba(255, 255, 255, 0.055)',
    glassFillElevated: isAndroid
      ? 'rgba(25, 32, 46, 0.98)'
      : 'rgba(255, 255, 255, 0.085)',
    glassFillSubtle: isAndroid
      ? 'rgba(15, 20, 29, 0.88)'
      : 'rgba(255, 255, 255, 0.035)',
    glassFillPressed: isAndroid
      ? 'rgba(34, 43, 60, 0.98)'
      : 'rgba(255, 255, 255, 0.12)',
    glassFillInput: isAndroid
      ? 'rgba(15, 20, 29, 0.94)'
      : 'rgba(255, 255, 255, 0.045)',
    glassFillTabBar: isAndroid
      ? 'rgba(18, 24, 35, 0.92)'
      : 'rgba(255, 255, 255, 0.09)',
    glassFillActivePill: isAndroid
      ? 'rgba(255, 255, 255, 0.13)'
      : 'rgba(255, 255, 255, 0.16)',
    glassFillSegmentedTrack: isAndroid
      ? 'rgba(14, 19, 28, 0.92)'
      : 'rgba(255, 255, 255, 0.04)',
    glassFillSegmentedThumb: isAndroid
      ? 'rgba(34, 44, 62, 0.98)'
      : 'rgba(255, 255, 255, 0.16)',

    // Directional 3D curved-glass specular rim (crisp subtle hairline on Android)
    specularBorder: isAndroid
      ? 'rgba(255, 255, 255, 0.09)'
      : 'rgba(255, 255, 255, 0.22)',
    specularBorderStrong: isAndroid
      ? 'rgba(255, 255, 255, 0.14)'
      : 'rgba(255, 255, 255, 0.34)',
    specularBorderSubtle: isAndroid
      ? 'rgba(255, 255, 255, 0.06)'
      : 'rgba(255, 255, 255, 0.13)',
    glassRimTop: isAndroid
      ? 'rgba(255, 255, 255, 0.14)'
      : 'rgba(255, 255, 255, 0.44)',
    glassRimSide: isAndroid
      ? 'rgba(255, 255, 255, 0.08)'
      : 'rgba(255, 255, 255, 0.18)',
    glassRimBottom: isAndroid
      ? 'rgba(255, 255, 255, 0.05)'
      : 'rgba(255, 255, 255, 0.08)',
    specularTopEdge: isAndroid
      ? 'rgba(255, 255, 255, 0.22)'
      : 'rgba(255, 255, 255, 0.62)',
    specularSheen: isAndroid
      ? ([
          'rgba(255, 255, 255, 0.05)',
          'rgba(255, 255, 255, 0.01)',
          'rgba(255, 255, 255, 0.00)',
          'rgba(255, 255, 255, 0.02)',
        ] as const)
      : ([
          'rgba(255, 255, 255, 0.22)',
          'rgba(255, 255, 255, 0.04)',
          'rgba(255, 255, 255, 0.00)',
          'rgba(255, 255, 255, 0.09)',
        ] as const),
    specularSheenSubtle: isAndroid
      ? ([
          'rgba(255, 255, 255, 0.03)',
          'rgba(255, 255, 255, 0.00)',
          'rgba(255, 255, 255, 0.00)',
          'rgba(255, 255, 255, 0.01)',
        ] as const)
      : ([
          'rgba(255, 255, 255, 0.13)',
          'rgba(255, 255, 255, 0.02)',
          'rgba(255, 255, 255, 0.00)',
          'rgba(255, 255, 255, 0.05)',
        ] as const),

    accent: '#0A84FF',
    accentSoft: 'rgba(10, 132, 255, 0.18)',
    accentBorder: 'rgba(10, 132, 255, 0.46)',
    emerald: '#30D158',
    emeraldSoft: 'rgba(48, 209, 88, 0.16)',
    emeraldBorder: 'rgba(48, 209, 88, 0.38)',
    teal: '#64D2FF',
    tealSoft: 'rgba(100, 210, 255, 0.14)',
    danger: '#FF453A',
    dangerSoft: 'rgba(255, 69, 58, 0.16)',
    dangerBorder: 'rgba(255, 69, 58, 0.38)',
    warning: '#FF9F0A',
    warningSoft: 'rgba(255, 159, 10, 0.17)',
    warningBorder: 'rgba(255, 159, 10, 0.42)',
    whatsapp: '#24B45C',
    whatsappSoft: 'rgba(36, 180, 92, 0.19)',
    whatsappBorder: 'rgba(48, 209, 88, 0.42)',

    textPrimary: '#FFFFFF',
    textSecondary: 'rgba(235, 235, 245, 0.65)',
    textTertiary: 'rgba(235, 235, 245, 0.40)',
    textOnAccent: '#FFFFFF',
    placeholder: 'rgba(235, 235, 245, 0.40)',

    backdropTint: 'rgba(4, 7, 13, 0.56)',
    shadowColor: '#000000',
    divider: 'rgba(255, 255, 255, 0.10)',
    avatarBg: 'rgba(255, 255, 255, 0.12)',
    avatarText: '#F2F2F7',
  },
  blur: {
    subtle: isAndroid ? 18 : 22,
    regular: isAndroid ? 28 : 34,
    prominent: isAndroid ? 40 : 48,
    chrome: isAndroid ? 44 : 54,
    modalBackdrop: isAndroid ? 32 : 40,
  },
  shadows: buildShadows(true, '#000000'),
  spacing,
  radii,
  typography,
};

/**
 * Apple Frost Liquid Glass (Light Mode)
 * Transparent crystal glass (not solid opaque white) over the original light backdrop.
 */
export const lightGlassTheme: GlassTheme = {
  mode: 'light',
  isDark: false,
  blurTint: 'light',
  colors: {
    ambientGradient: ['#F2F4F8', '#E9EEF6', '#F5F6FA'] as const,
    orbPrimary: 'rgba(10, 132, 255, 0.11)',
    orbSecondary: 'rgba(94, 92, 230, 0.09)',
    orbAccent: 'rgba(52, 199, 89, 0.08)',

    // Ultra-clear glass tints on iOS; crisp flagship snow-white Material surfaces on Android
    glassFill: isAndroid
      ? 'rgba(255, 255, 255, 0.96)'
      : 'rgba(255, 255, 255, 0.24)',
    glassFillElevated: isAndroid
      ? '#FFFFFF'
      : 'rgba(255, 255, 255, 0.34)',
    glassFillSubtle: isAndroid
      ? 'rgba(243, 246, 252, 0.94)'
      : 'rgba(255, 255, 255, 0.16)',
    glassFillPressed: isAndroid
      ? 'rgba(236, 241, 249, 0.98)'
      : 'rgba(255, 255, 255, 0.42)',
    glassFillInput: isAndroid
      ? '#FFFFFF'
      : 'rgba(255, 255, 255, 0.26)',
    glassFillTabBar: isAndroid
      ? 'rgba(255, 255, 255, 0.95)'
      : 'rgba(255, 255, 255, 0.30)',
    glassFillActivePill: isAndroid
      ? 'rgba(0, 122, 255, 0.11)'
      : 'rgba(255, 255, 255, 0.48)',
    glassFillSegmentedTrack: isAndroid
      ? 'rgba(226, 232, 244, 0.92)'
      : 'rgba(210, 220, 236, 0.24)',
    glassFillSegmentedThumb: isAndroid
      ? '#FFFFFF'
      : 'rgba(255, 255, 255, 0.52)',

    // Directional 3D curved-glass specular rim on iOS; crisp hairline contours on Android
    specularBorder: isAndroid
      ? 'rgba(15, 23, 42, 0.08)'
      : 'rgba(255, 255, 255, 0.86)',
    specularBorderStrong: isAndroid
      ? 'rgba(15, 23, 42, 0.11)'
      : 'rgba(255, 255, 255, 0.96)',
    specularBorderSubtle: isAndroid
      ? 'rgba(15, 23, 42, 0.06)'
      : 'rgba(60, 60, 67, 0.12)',
    glassRimTop: isAndroid
      ? 'rgba(15, 23, 42, 0.06)'
      : 'rgba(255, 255, 255, 0.98)',
    glassRimSide: isAndroid
      ? 'rgba(15, 23, 42, 0.07)'
      : 'rgba(255, 255, 255, 0.72)',
    glassRimBottom: isAndroid
      ? 'rgba(15, 23, 42, 0.10)'
      : 'rgba(15, 23, 42, 0.10)',
    specularTopEdge: isAndroid
      ? 'rgba(255, 255, 255, 0.7)'
      : 'rgba(255, 255, 255, 1.0)',
    specularSheen: isAndroid
      ? ([
          'rgba(255, 255, 255, 0.40)',
          'rgba(255, 255, 255, 0.00)',
          'rgba(255, 255, 255, 0.00)',
          'rgba(15, 23, 42, 0.02)',
        ] as const)
      : ([
          'rgba(255, 255, 255, 0.62)',
          'rgba(255, 255, 255, 0.14)',
          'rgba(255, 255, 255, 0.00)',
          'rgba(255, 255, 255, 0.28)',
        ] as const),
    specularSheenSubtle: isAndroid
      ? ([
          'rgba(255, 255, 255, 0.20)',
          'rgba(255, 255, 255, 0.00)',
          'rgba(255, 255, 255, 0.00)',
          'rgba(15, 23, 42, 0.01)',
        ] as const)
      : ([
          'rgba(255, 255, 255, 0.42)',
          'rgba(255, 255, 255, 0.08)',
          'rgba(255, 255, 255, 0.00)',
          'rgba(255, 255, 255, 0.18)',
        ] as const),

    accent: '#007AFF',
    accentSoft: 'rgba(0, 122, 255, 0.13)',
    accentBorder: 'rgba(0, 122, 255, 0.36)',
    emerald: '#28A745',
    emeraldSoft: 'rgba(52, 199, 89, 0.14)',
    emeraldBorder: 'rgba(52, 199, 89, 0.36)',
    teal: '#0A84FF',
    tealSoft: 'rgba(10, 132, 255, 0.10)',
    danger: '#FF3B30',
    dangerSoft: 'rgba(255, 59, 48, 0.13)',
    dangerBorder: 'rgba(255, 59, 48, 0.32)',
    warning: '#FF9500',
    warningSoft: 'rgba(255, 149, 0, 0.13)',
    warningBorder: 'rgba(255, 149, 0, 0.36)',
    whatsapp: '#22A855',
    whatsappSoft: 'rgba(34, 168, 85, 0.14)',
    whatsappBorder: 'rgba(34, 168, 85, 0.36)',

    textPrimary: '#1C1C1E',
    textSecondary: 'rgba(60, 60, 67, 0.66)',
    textTertiary: 'rgba(60, 60, 67, 0.44)',
    textOnAccent: '#FFFFFF',
    placeholder: 'rgba(60, 60, 67, 0.44)',

    backdropTint: 'rgba(15, 23, 42, 0.24)',
    shadowColor: '#0F172A',
    divider: 'rgba(60, 60, 67, 0.10)',
    avatarBg: 'rgba(255, 255, 255, 0.42)',
    avatarText: '#1C1C1E',
  },
  blur: {
    subtle: isAndroid ? 18 : 22,
    regular: isAndroid ? 28 : 34,
    prominent: isAndroid ? 40 : 48,
    chrome: isAndroid ? 44 : 54,
    modalBackdrop: isAndroid ? 28 : 36,
  },
  shadows: buildShadows(false, '#0F172A'),
  spacing,
  radii,
  typography,
};
