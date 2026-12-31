import React from 'react';
import {
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useGlassTheme } from '../../theme';

export interface AmbientBackgroundProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Seamless, shape-free atmospheric gradient backdrop matching the reference
 * Apple Obsidian Liquid Glass aesthetic: pure smooth blurry light diffusion
 * with zero circles or geometric shapes on both iOS and Android.
 */
export function AmbientBackground({ children, style }: AmbientBackgroundProps) {
  const { theme } = useGlassTheme();

  return (
    <View style={[styles.container, style]}>
      {/* Base obsidian / frost canvas */}
      <LinearGradient
        colors={[...theme.colors.ambientGradient]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Smooth upper-right misty titanium-slate wash (zero hard edges) */}
      <LinearGradient
        pointerEvents="none"
        colors={
          theme.isDark
            ? [
                'rgba(74, 96, 120, 0.46)',
                'rgba(46, 63, 82, 0.30)',
                'rgba(22, 31, 43, 0.12)',
                'rgba(6, 8, 11, 0)',
              ]
            : [
                'rgba(196, 214, 238, 0.55)',
                'rgba(216, 228, 245, 0.28)',
                'rgba(242, 244, 248, 0)',
                'rgba(242, 244, 248, 0)',
              ]
        }
        locations={[0, 0.26, 0.56, 0.85]}
        start={{ x: 1, y: 0.14 }}
        end={{ x: 0.08, y: 0.68 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Subtle top and bottom vignette so diffusion sits softly behind cards */}
      <LinearGradient
        pointerEvents="none"
        colors={
          theme.isDark
            ? [
                'rgba(5, 7, 10, 0.55)',
                'rgba(5, 7, 10, 0)',
                'rgba(5, 7, 10, 0)',
                'rgba(5, 7, 10, 0.72)',
              ]
            : [
                'rgba(242, 244, 248, 0.35)',
                'rgba(242, 244, 248, 0)',
                'rgba(242, 244, 248, 0)',
                'rgba(242, 244, 248, 0.45)',
              ]
        }
        locations={[0, 0.18, 0.62, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
