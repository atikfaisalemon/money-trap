import React, { useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useGlassTheme } from '../../theme';
import { GlassSurface, type GlassSurfaceTone } from './GlassSurface';

export type GlassCardVariant = 'regular' | 'elevated' | 'subtle' | 'accent';

export interface GlassCardProps {
  children?: React.ReactNode;
  variant?: GlassCardVariant;
  radius?: number;
  padding?: number;
  intensity?: number;
  elevatedShadow?: boolean;
  onPress?: (event: GestureResponderEvent) => void;
  onLongPress?: (event: GestureResponderEvent) => void;
  disabled?: boolean;
  haptic?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}

export function GlassCard({
  children,
  variant = 'regular',
  radius,
  padding,
  intensity,
  elevatedShadow = true,
  onPress,
  onLongPress,
  disabled = false,
  haptic = true,
  style,
  contentStyle,
}: GlassCardProps) {
  const { theme } = useGlassTheme();
  const scale = useRef(new Animated.Value(1)).current;

  const resolvedRadius = radius ?? theme.radii.lg;
  const resolvedPadding = padding ?? theme.spacing.lg;

  const tone: GlassSurfaceTone =
    variant === 'elevated'
      ? 'elevated'
      : variant === 'subtle'
      ? 'subtle'
      : 'regular';

  const borderColor =
    variant === 'accent' ? theme.colors.accentBorder : undefined;

  const backgroundColor =
    variant === 'accent' ? theme.colors.accentSoft : undefined;

  const shadowStyle: ViewStyle = elevatedShadow
    ? variant === 'elevated'
      ? theme.shadows.elevated
      : variant === 'subtle'
      ? theme.shadows.subtle
      : theme.shadows.card
    : {};

  const animateTo = (value: number) => {
    Animated.spring(scale, {
      toValue: value,
      useNativeDriver: true,
      speed: 38,
      bounciness: 6,
    }).start();
  };

  const surface = (
    <GlassSurface
      tone={tone}
      interactive={Boolean(onPress || onLongPress)}
      intensity={intensity}
      borderRadius={resolvedRadius}
      borderColor={borderColor}
      backgroundColor={backgroundColor}
      sheen={variant === 'subtle' ? 'subtle' : 'regular'}
      contentStyle={[{ padding: resolvedPadding }, contentStyle]}
    >
      {children}
    </GlassSurface>
  );

  if (onPress || onLongPress) {
    return (
      <Animated.View
        style={[
          shadowStyle,
          { borderRadius: resolvedRadius, transform: [{ scale }] },
          disabled && styles.disabled,
          style,
        ]}
      >
        <Pressable
          disabled={disabled}
          onPress={(e) => {
            if (haptic) {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
                () => {}
              );
            }
            onPress?.(e);
          }}
          onLongPress={(e) => {
            if (haptic) {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
                () => {}
              );
            }
            onLongPress?.(e);
          }}
          onPressIn={() => animateTo(0.98)}
          onPressOut={() => animateTo(1)}
        >
          {surface}
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <View
      style={[
        shadowStyle,
        { borderRadius: resolvedRadius },
        style,
      ]}
    >
      {surface}
    </View>
  );
}

const styles = StyleSheet.create({
  disabled: {
    opacity: 0.52,
  },
});
