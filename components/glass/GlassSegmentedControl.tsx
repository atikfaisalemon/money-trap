import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { GlassView } from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useGlassTheme } from '../../theme';
import { GlassSurface, HAS_NATIVE_LIQUID_GLASS } from './GlassSurface';

export interface GlassSegmentOption<T extends string> {
  value: T;
  label: string;
  count?: number;
  icon?: keyof typeof Ionicons.glyphMap;
  accentColor?: string;
  badgeSoftBg?: string;
}

export interface GlassSegmentedControlProps<T extends string> {
  options: readonly GlassSegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}

const TRACK_PADDING = 4;

/**
 * Authentic Apple iOS 26 Liquid Glass Segmented Control.
 * The active liquid glass droplet physically stretches horizontally and squashes
 * vertically as it glides across segments, then settles with surface-tension bounce.
 */
export function GlassSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  style,
}: GlassSegmentedControlProps<T>) {
  const { theme } = useGlassTheme();
  const [trackWidth, setTrackWidth] = useState(0);
  const translateX = useRef(new Animated.Value(0)).current;
  const dropletMorph = useRef(new Animated.Value(0)).current;
  const didInitRef = useRef(false);
  const prevIndexRef = useRef(0);
  const [jumpDistance, setJumpDistance] = useState(1);

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );
  const count = Math.max(options.length, 1);
  const innerWidth = Math.max(trackWidth - TRACK_PADDING * 2, 0);
  const segmentWidth = innerWidth / count;

  useEffect(() => {
    if (segmentWidth <= 0) return;
    const target = selectedIndex * segmentWidth;

    if (!didInitRef.current) {
      didInitRef.current = true;
      prevIndexRef.current = selectedIndex;
      translateX.setValue(target);
      return;
    }

    const distance = Math.max(1, Math.abs(selectedIndex - prevIndexRef.current));
    prevIndexRef.current = selectedIndex;
    setJumpDistance(distance);

    dropletMorph.stopAnimation();
    dropletMorph.setValue(0);

    Animated.parallel([
      Animated.spring(translateX, {
        toValue: target,
        useNativeDriver: true,
        stiffness: distance >= 2 ? 195 : 240,
        damping: 21,
        mass: 0.88,
      }),
      Animated.sequence([
        Animated.timing(dropletMorph, {
          toValue: 1,
          duration: distance >= 2 ? 120 : 90,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(dropletMorph, {
          toValue: 0,
          useNativeDriver: true,
          stiffness: 270,
          damping: 13,
          mass: 0.7,
        }),
      ]),
    ]).start();
  }, [selectedIndex, segmentWidth, translateX, dropletMorph]);

  const maxScaleX = jumpDistance >= 2 ? 1.26 : 1.15;
  const minScaleY = jumpDistance >= 2 ? 0.85 : 0.91;

  const dropletScaleX = dropletMorph.interpolate({
    inputRange: [-0.25, 0, 1],
    outputRange: [0.95, 1, maxScaleX],
  });

  const dropletScaleY = dropletMorph.interpolate({
    inputRange: [-0.25, 0, 1],
    outputRange: [1.05, 1, minScaleY],
  });

  const dropletGlintOpacity = dropletMorph.interpolate({
    inputRange: [0, 1],
    outputRange: [0.55, 1],
  });

  const handleLayout = (e: LayoutChangeEvent) => {
    setTrackWidth(e.nativeEvent.layout.width);
  };

  return (
    <View onLayout={handleLayout} style={[theme.shadows.subtle, style]}>
      <GlassSurface
        tone="subtle"
        glassStyle="regular"
        borderRadius={theme.radii.pill}
        borderColor={theme.colors.specularBorderSubtle}
        backgroundColor={
          HAS_NATIVE_LIQUID_GLASS
            ? undefined
            : theme.colors.glassFillSegmentedTrack
        }
        sheen="subtle"
        topHighlight={false}
        contentStyle={styles.trackContent}
      >
        {/* Sliding Liquid Water-Droplet Thumb */}
        {segmentWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.thumb,
              theme.shadows.pill,
              {
                width: segmentWidth,
                transform: [
                  { translateX },
                  { scaleX: dropletScaleX },
                  { scaleY: dropletScaleY },
                ],
              },
            ]}
          >
            {HAS_NATIVE_LIQUID_GLASS ? (
              <GlassView
                glassEffectStyle="clear"
                isInteractive
                colorScheme={theme.mode}
                tintColor={
                  theme.isDark
                    ? 'rgba(255, 255, 255, 0.12)'
                    : 'rgba(255, 255, 255, 0.40)'
                }
                style={styles.nativeThumb}
              />
            ) : (
              <View
                style={[
                  styles.fallbackThumb,
                  Platform.OS === 'android'
                    ? {
                        backgroundColor: theme.colors.glassFillSegmentedThumb,
                        borderColor: theme.colors.specularBorderSubtle,
                      }
                    : {
                        backgroundColor: theme.colors.glassFillSegmentedThumb,
                        borderTopColor: theme.colors.glassRimTop,
                        borderLeftColor: theme.colors.glassRimSide,
                        borderRightColor: theme.colors.glassRimSide,
                        borderBottomColor: theme.colors.glassRimBottom,
                      },
                ]}
              >
                {Platform.OS !== 'android' && (
                  <>
                    <LinearGradient
                      colors={[...theme.colors.specularSheen]}
                      locations={[0, 0.34, 0.65, 1]}
                      start={{ x: 0.05, y: 0 }}
                      end={{ x: 0.95, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />
                    <Animated.View
                      style={[
                        styles.thumbTopEdgeWrap,
                        { opacity: dropletGlintOpacity },
                      ]}
                    >
                      <LinearGradient
                        colors={[
                          'rgba(255, 255, 255, 0)',
                          theme.colors.specularTopEdge,
                          'rgba(255, 255, 255, 0)',
                        ]}
                        locations={[0, 0.5, 1]}
                        start={{ x: 0, y: 0.5 }}
                        end={{ x: 1, y: 0.5 }}
                        style={StyleSheet.absoluteFill}
                      />
                    </Animated.View>
                  </>
                )}
              </View>
            )}
          </Animated.View>
        )}

        {options.map((opt) => {
          const selected = opt.value === value;
          const activeColor = opt.accentColor ?? theme.colors.textPrimary;
          const textColor = selected
            ? activeColor
            : theme.colors.textSecondary;

          return (
            <Pressable
              key={opt.value}
              accessibilityRole="tab"
              accessibilityState={selected ? { selected: true } : {}}
              onPress={() => {
                if (!selected) {
                  Haptics.selectionAsync().catch(() => {});
                  onChange(opt.value);
                }
              }}
              style={styles.segment}
            >
              {opt.icon ? (
                <Ionicons name={opt.icon} size={15} color={textColor} />
              ) : null}
              <Text
                numberOfLines={1}
                style={[
                  theme.typography.caption,
                  {
                    color: textColor,
                    fontWeight: selected ? '600' : '500',
                  },
                ]}
              >
                {opt.label}
              </Text>
              {typeof opt.count === 'number' ? (
                <View
                  style={[
                    styles.countBadge,
                    {
                      backgroundColor: selected
                        ? opt.accentColor ?? theme.colors.accent
                        : opt.count > 0 && opt.badgeSoftBg
                        ? opt.badgeSoftBg
                        : theme.isDark
                        ? 'rgba(255, 255, 255, 0.12)'
                        : 'rgba(60, 60, 67, 0.10)',
                    },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.micro,
                      styles.tabular,
                      {
                        color: selected
                          ? theme.colors.textOnAccent
                          : opt.count > 0 && opt.accentColor && opt.badgeSoftBg
                          ? opt.accentColor
                          : theme.colors.textSecondary,
                      },
                    ]}
                  >
                    {opt.count}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </GlassSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  trackContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: TRACK_PADDING,
    minHeight: 42,
  },
  thumb: {
    position: 'absolute',
    top: TRACK_PADDING,
    bottom: TRACK_PADDING,
    left: TRACK_PADDING,
    borderRadius: 9999,
  },
  nativeThumb: {
    flex: 1,
    borderRadius: 9999,
    overflow: 'hidden',
  },
  fallbackThumb: {
    flex: 1,
    borderRadius: 9999,
    borderWidth: StyleSheet.hairlineWidth * 1.5,
    overflow: 'hidden',
  },
  thumbTopEdgeWrap: {
    position: 'absolute',
    top: 0,
    left: 12,
    right: 12,
    height: 1.5,
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 6,
  },
  countBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
});
