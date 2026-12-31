import React from 'react';
import {
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { BlurView } from 'expo-blur';
import {
  GlassView,
  isLiquidGlassAvailable,
  type GlassStyle,
} from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import { useGlassTheme } from '../../theme';

export type GlassSurfaceTone =
  | 'regular'
  | 'elevated'
  | 'subtle'
  | 'input'
  | 'tabBar';

export interface GlassSurfaceProps {
  children?: React.ReactNode;
  tone?: GlassSurfaceTone;
  /** Override native Apple iOS 26 UIGlassEffect style ('clear' | 'regular' | 'none') */
  glassStyle?: GlassStyle;
  /** Enable native Apple interactive liquid glass touch shimmer on iOS 26+ */
  interactive?: boolean;
  intensity?: number;
  borderRadius?: number;
  borderColor?: string;
  backgroundColor?: string;
  sheen?: 'regular' | 'subtle' | 'elevated' | 'none';
  topHighlight?: boolean;
  bottomHighlight?: boolean;
  innerBevel?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}

export const HAS_NATIVE_LIQUID_GLASS =
  Platform.OS === 'ios' && isLiquidGlassAvailable();

/**
 * Core Apple Liquid Glass surface.
 * - On iOS 26+: renders Apple's literal native `UIGlassEffect` ('clear' crystal glass by default).
 * - On Android & iOS < 26: renders crystal-clear transparent glass with 3D directional
 *   rim lighting (bright top/left catchlight, subtle bottom refraction) and glossy sheen.
 */
export function GlassSurface({
  children,
  tone = 'regular',
  glassStyle,
  interactive = false,
  intensity,
  borderRadius,
  borderColor,
  backgroundColor,
  sheen = 'regular',
  topHighlight = true,
  style,
  contentStyle,
}: GlassSurfaceProps) {
  const { theme } = useGlassTheme();
  const radius = borderRadius ?? theme.radii.lg;

  // Authentic Apple iOS 26 Native Liquid Glass
  if (HAS_NATIVE_LIQUID_GLASS) {
    const nativeStyle: GlassStyle =
      glassStyle ?? (tone === 'elevated' ? 'regular' : 'clear');

    return (
      <GlassView
        glassEffectStyle={nativeStyle}
        tintColor={backgroundColor}
        isInteractive={interactive}
        colorScheme={theme.mode}
        style={[
          styles.nativeOuter,
          { borderRadius: radius },
          style,
        ]}
      >
        <View style={contentStyle}>{children}</View>
      </GlassView>
    );
  }

  // Crystal-clear optical glass fallback (Android & iOS < 26)
  const resolvedFill =
    backgroundColor ??
    (tone === 'elevated'
      ? theme.colors.glassFillElevated
      : tone === 'subtle'
      ? theme.colors.glassFillSubtle
      : tone === 'input'
      ? theme.colors.glassFillInput
      : tone === 'tabBar'
      ? theme.colors.glassFillTabBar
      : theme.colors.glassFill);

  const resolvedIntensity =
    intensity ??
    (tone === 'elevated'
      ? theme.blur.prominent
      : tone === 'subtle'
      ? theme.blur.subtle
      : tone === 'tabBar'
      ? theme.blur.chrome
      : theme.blur.regular);

  const sheenColors =
    sheen === 'subtle'
      ? theme.colors.specularSheenSubtle
      : theme.colors.specularSheen;

  const highlightInset = Math.min(Math.max(radius * 0.4, 10), 26);

  const isAndroid = Platform.OS === 'android';

  // On Android, rounded views with mixed borderTopColor/borderBottomColor render
  // jagged mitered top-edge artifacts. Always use a clean uniform borderColor on Android.
  const rimStyle: ViewStyle = isAndroid
    ? {
        borderColor: borderColor ?? theme.colors.specularBorder,
      }
    : borderColor
    ? {
        borderColor,
        borderTopColor: theme.isDark ? borderColor : theme.colors.glassRimTop,
      }
    : {
        borderTopColor: theme.colors.glassRimTop,
        borderLeftColor: theme.colors.glassRimSide,
        borderRightColor: theme.colors.glassRimSide,
        borderBottomColor: theme.colors.glassRimBottom,
      };

  // On Android, only apply BlurView to the floating tabBar dock so regular
  // cards, inputs, and lists stay razor-sharp, high-contrast, and 60fps smooth.
  const shouldRenderBlur = !isAndroid || tone === 'tabBar';

  return (
    <View
      style={[
        styles.outer,
        { borderRadius: radius },
        rimStyle,
        style,
      ]}
    >
      {/* Frosted optical blur (all tones on iOS; floating tabBar only on Android) */}
      {shouldRenderBlur && (
        <BlurView
          intensity={resolvedIntensity}
          tint={theme.blurTint}
          blurMethod={isAndroid ? 'dimezisBlurViewSdk31Plus' : 'none'}
          blurReductionFactor={isAndroid ? 3 : undefined}
          style={StyleSheet.absoluteFill}
        />
      )}

      {/* Surface fill */}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: resolvedFill }]}
      />

      {/* Glossy curved-glass light reflection sweep (iOS only) */}
      {!isAndroid && sheen !== 'none' && (
        <LinearGradient
          pointerEvents="none"
          colors={[...sheenColors]}
          locations={[0, 0.34, 0.65, 1]}
          start={{ x: 0.05, y: 0 }}
          end={{ x: 0.95, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      )}

      {/* Razor-crisp top rim specular catchlight (iOS only — avoids white top stripe on Android) */}
      {!isAndroid && topHighlight && (
        <LinearGradient
          pointerEvents="none"
          colors={[
            'rgba(255, 255, 255, 0)',
            theme.colors.specularTopEdge,
            'rgba(255, 255, 255, 0)',
          ]}
          locations={[0, 0.5, 1]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[
            styles.topEdge,
            {
              left: highlightInset,
              right: highlightInset,
            },
          ]}
        />
      )}

      <View style={contentStyle}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  nativeOuter: {
    overflow: 'hidden',
  },
  outer: {
    overflow: 'hidden',
    borderWidth: 1,
  },
  topEdge: {
    position: 'absolute',
    top: 0,
    height: 1.5,
    opacity: 0.9,
  },
});
