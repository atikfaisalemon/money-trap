import React, { useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useGlassTheme } from '../../theme';
import { GlassSurface } from './GlassSurface';

export type GlassButtonVariant =
  | 'glass'
  | 'primary'
  | 'whatsapp'
  | 'whatsappGlass'
  | 'secondary'
  | 'danger'
  | 'ghost';
export type GlassButtonSize = 'sm' | 'md' | 'lg';

export interface GlassButtonProps {
  title: string;
  onPress?: (event: GestureResponderEvent) => void;
  variant?: GlassButtonVariant;
  size?: GlassButtonSize;
  icon?: keyof typeof Ionicons.glyphMap | React.ReactNode;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  haptic?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

const SIZE_CONFIG: Record<
  GlassButtonSize,
  { height: number; paddingHorizontal: number; fontSize: number; iconSize: number }
> = {
  sm: { height: 38, paddingHorizontal: 14, fontSize: 13, iconSize: 15 },
  md: { height: 48, paddingHorizontal: 18, fontSize: 15, iconSize: 17 },
  lg: { height: 54, paddingHorizontal: 22, fontSize: 16, iconSize: 19 },
};

export function GlassButton({
  title,
  onPress,
  variant = 'glass',
  size = 'md',
  icon,
  iconPosition = 'left',
  loading = false,
  disabled = false,
  fullWidth = false,
  haptic = true,
  style,
  textStyle,
}: GlassButtonProps) {
  const { theme } = useGlassTheme();
  const scale = useRef(new Animated.Value(1)).current;
  const metrics = SIZE_CONFIG[size];
  const isDisabled = disabled || loading;

  const animateTo = (value: number) => {
    Animated.spring(scale, {
      toValue: value,
      useNativeDriver: true,
      speed: 42,
      bounciness: 6,
    }).start();
  };

  const getVariantStyles = () => {
    switch (variant) {
      case 'primary':
        return {
          backgroundColor: theme.colors.accent,
          borderColor: 'rgba(255, 255, 255, 0.28)',
          textColor: theme.colors.textOnAccent,
          sheen: 'subtle' as const,
          solid: true,
        };
      case 'whatsapp':
        return {
          backgroundColor: theme.colors.whatsapp,
          borderColor: 'rgba(255, 255, 255, 0.26)',
          textColor: '#FFFFFF',
          sheen: 'subtle' as const,
          solid: true,
        };
      case 'whatsappGlass':
        return {
          backgroundColor: theme.colors.whatsappSoft,
          borderColor: theme.colors.whatsappBorder,
          textColor: theme.colors.emerald,
          sheen: 'regular' as const,
          solid: false,
        };
      case 'secondary':
        return {
          backgroundColor: theme.colors.emeraldSoft,
          borderColor: theme.colors.emeraldBorder,
          textColor: theme.colors.emerald,
          sheen: 'regular' as const,
          solid: false,
        };
      case 'danger':
        return {
          backgroundColor: theme.colors.dangerSoft,
          borderColor: theme.colors.dangerBorder,
          textColor: theme.colors.danger,
          sheen: 'regular' as const,
          solid: false,
        };
      case 'ghost':
        return {
          backgroundColor: 'transparent',
          borderColor: 'transparent',
          textColor: theme.colors.textPrimary,
          sheen: 'none' as const,
          solid: false,
        };
      case 'glass':
      default:
        return {
          backgroundColor: undefined,
          borderColor: theme.colors.specularBorderStrong,
          textColor: theme.colors.textPrimary,
          sheen: 'elevated' as const,
          solid: false,
        };
    }
  };

  const variantStyles = getVariantStyles();

  const renderIcon = () => {
    if (!icon) return null;
    if (typeof icon === 'string') {
      return (
        <Ionicons
          name={icon as keyof typeof Ionicons.glyphMap}
          size={metrics.iconSize}
          color={variantStyles.textColor}
        />
      );
    }
    return icon;
  };

  const content = (
    <View
      style={[
        styles.row,
        {
          minHeight: metrics.height,
          paddingHorizontal: metrics.paddingHorizontal,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={variantStyles.textColor} />
      ) : (
        <>
          {iconPosition === 'left' && renderIcon()}
          <Text
            numberOfLines={1}
            style={[
              styles.label,
              {
                fontSize: metrics.fontSize,
                color: variantStyles.textColor,
              },
              textStyle,
            ]}
          >
            {title}
          </Text>
          {iconPosition === 'right' && renderIcon()}
        </>
      )}
    </View>
  );

  return (
    <Animated.View
      style={[
        fullWidth && styles.fullWidth,
        variant !== 'ghost' && theme.shadows.pill,
        { borderRadius: theme.radii.pill, transform: [{ scale }] },
        isDisabled && styles.disabled,
        style,
      ]}
    >
      <Pressable
        disabled={isDisabled}
        onPress={(e) => {
          if (haptic) {
            Haptics.impactAsync(
              variantStyles.solid
                ? Haptics.ImpactFeedbackStyle.Medium
                : Haptics.ImpactFeedbackStyle.Light
            ).catch(() => {});
          }
          onPress?.(e);
        }}
        onPressIn={() => animateTo(0.96)}
        onPressOut={() => animateTo(1)}
      >
        {variant === 'ghost' ? (
          <View style={{ borderRadius: theme.radii.pill }}>{content}</View>
        ) : (
          <GlassSurface
            tone="elevated"
            interactive
            borderRadius={theme.radii.pill}
            backgroundColor={variantStyles.backgroundColor}
            borderColor={variantStyles.borderColor}
            sheen={variantStyles.sheen}
            topHighlight={!variantStyles.solid}
          >
            {content}
          </GlassSurface>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fullWidth: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  label: {
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  disabled: {
    opacity: 0.45,
  },
});
