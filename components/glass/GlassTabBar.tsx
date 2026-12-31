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
} from 'react-native';
import type { Tabs } from 'expo-router';
import { GlassContainer, GlassView } from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGlassTheme } from '../../theme';
import { GlassSurface, HAS_NATIVE_LIQUID_GLASS } from './GlassSurface';

type ExpoTabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

export type GlassTabBarProps = ExpoTabBarProps & {
  horizontalInset?: number;
  /** Optional detached circular iOS 26 Liquid Glass "+" action button on the right */
  onAddPress?: () => void;
};

const PILL_PADDING = 5;

/**
 * Authentic iOS 26 Liquid Glass Floating Tab Bar + Detached Circular "+" Action Button
 * with water-droplet stretch-and-settle liquid morphing transition between tabs.
 */
export function GlassTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  horizontalInset = 20,
  onAddPress,
}: GlassTabBarProps) {
  const { theme } = useGlassTheme();
  const insets = useSafeAreaInsets();
  const [barWidth, setBarWidth] = useState(0);
  const addScale = useRef(new Animated.Value(1)).current;
  const didInitRef = useRef(false);
  const prevIndexRef = useRef(0);

  const visibleRoutes = state.routes.filter((route) => {
    const options = descriptors[route.key]?.options as
      | (typeof descriptors[string]['options'] & { href?: string | null })
      | undefined;
    return options?.href !== null;
  });

  const activeVisibleIndex = Math.max(
    0,
    visibleRoutes.findIndex((r) => r.key === state.routes[state.index]?.key)
  );

  const tabCount = Math.max(visibleRoutes.length, 1);
  const innerWidth = Math.max(barWidth - PILL_PADDING * 2, 0);
  const tabWidth = innerWidth / tabCount;

  const translateX = useRef(new Animated.Value(0)).current;
  const dropletMorph = useRef(new Animated.Value(0)).current;
  const [jumpDistance, setJumpDistance] = useState(1);

  useEffect(() => {
    if (tabWidth <= 0) return;
    const target = activeVisibleIndex * tabWidth;

    if (!didInitRef.current) {
      didInitRef.current = true;
      prevIndexRef.current = activeVisibleIndex;
      translateX.setValue(target);
      return;
    }

    const distance = Math.max(
      1,
      Math.abs(activeVisibleIndex - prevIndexRef.current)
    );
    prevIndexRef.current = activeVisibleIndex;
    setJumpDistance(distance);

    dropletMorph.stopAnimation();
    dropletMorph.setValue(0);

    Animated.parallel([
      Animated.spring(translateX, {
        toValue: target,
        useNativeDriver: true,
        stiffness: distance >= 2 ? 190 : 230,
        damping: 21,
        mass: 0.9,
      }),
      Animated.sequence([
        Animated.timing(dropletMorph, {
          toValue: 1,
          duration: distance >= 2 ? 125 : 95,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(dropletMorph, {
          toValue: 0,
          useNativeDriver: true,
          stiffness: 260,
          damping: 13,
          mass: 0.72,
        }),
      ]),
    ]).start();
  }, [activeVisibleIndex, tabWidth, translateX, dropletMorph]);

  const maxScaleX = jumpDistance >= 2 ? 1.28 : 1.16;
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

  const handleLayout = (event: LayoutChangeEvent) => {
    setBarWidth(event.nativeEvent.layout.width);
  };

  const animateAdd = (toValue: number) => {
    Animated.spring(addScale, {
      toValue,
      useNativeDriver: true,
      speed: 40,
      bounciness: 6,
    }).start();
  };

  const barRow = (
    <View style={styles.row} pointerEvents="box-none">
      {/* Main Floating Liquid Glass Capsule */}
      <View
        onLayout={handleLayout}
        style={[
          styles.capsuleShadow,
          theme.shadows.floating,
          { borderRadius: theme.radii.pill },
        ]}
      >
        <GlassSurface
          tone="tabBar"
          interactive
          borderRadius={theme.radii.pill}
          sheen="regular"
          topHighlight
          contentStyle={styles.barContent}
        >
          {/* Liquid Water-Droplet Sliding Lens */}
          {tabWidth > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.activePill,
                theme.shadows.pill,
                {
                  width: tabWidth,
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
                      ? 'rgba(255, 255, 255, 0.10)'
                      : 'rgba(255, 255, 255, 0.35)'
                  }
                  style={styles.nativeDroplet}
                />
              ) : (
                <View
                  style={[
                    styles.fallbackDroplet,
                    Platform.OS === 'android'
                      ? {
                          backgroundColor: theme.colors.glassFillActivePill,
                          borderColor: theme.colors.specularBorderSubtle,
                        }
                      : {
                          backgroundColor: theme.colors.glassFillActivePill,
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
                          styles.pillTopEdgeWrap,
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

          {visibleRoutes.map((route) => {
            const { options } = descriptors[route.key];
            const isFocused = state.routes[state.index]?.key === route.key;

            const label =
              typeof options.tabBarLabel === 'string'
                ? options.tabBarLabel
                : options.title !== undefined
                ? options.title
                : route.name;

            const color = isFocused
              ? theme.colors.accent
              : theme.colors.textSecondary;

            const onPress = () => {
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                Haptics.selectionAsync().catch(() => {});
                navigateToTab(route.key);
              }
            };

            const onLongPress = () => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
                () => {}
              );
              emitter.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
                onPress={onPress}
                onLongPress={onLongPress}
                style={styles.tabItem}
              >
                {options.tabBarIcon
                  ? options.tabBarIcon({
                      focused: isFocused,
                      color,
                      size: 20,
                    })
                  : null}
                <Text
                  numberOfLines={1}
                  style={[
                    styles.tabLabel,
                    {
                      color,
                      fontWeight: isFocused ? '600' : '500',
                    },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </GlassSurface>
      </View>

      {/* Signature iOS 26 Detached Circular Liquid Glass "+" Button */}
      {onAddPress ? (
        <Animated.View
          style={[
            styles.addShadow,
            theme.shadows.floating,
            {
              borderRadius: 31,
              transform: [{ scale: addScale }],
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add new person"
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
                () => {}
              );
              onAddPress();
            }}
            onPressIn={() => animateAdd(0.92)}
            onPressOut={() => animateAdd(1)}
          >
            <GlassSurface
              tone="tabBar"
              interactive
              borderRadius={31}
              sheen="regular"
              topHighlight
              contentStyle={styles.addButton}
            >
              <Ionicons
                name="add"
                size={28}
                color={theme.colors.textPrimary}
              />
            </GlassSurface>
          </Pressable>
        </Animated.View>
      ) : null}
    </View>
  );

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          left: horizontalInset,
          right: horizontalInset,
          bottom: Math.max(insets.bottom, 14),
        },
      ]}
    >
      {HAS_NATIVE_LIQUID_GLASS ? (
        <GlassContainer spacing={16} pointerEvents="box-none">
          {barRow}
        </GlassContainer>
      ) : (
        barRow
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    zIndex: 50,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  capsuleShadow: {
    flex: 1,
  },
  barContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: PILL_PADDING,
    height: 62,
  },
  activePill: {
    position: 'absolute',
    top: PILL_PADDING,
    bottom: PILL_PADDING,
    left: PILL_PADDING,
    borderRadius: 9999,
  },
  nativeDroplet: {
    flex: 1,
    borderRadius: 9999,
    overflow: 'hidden',
  },
  fallbackDroplet: {
    flex: 1,
    borderRadius: 9999,
    borderWidth: StyleSheet.hairlineWidth * 1.5,
    overflow: 'hidden',
  },
  pillTopEdgeWrap: {
    position: 'absolute',
    top: 0,
    left: 14,
    right: 14,
    height: 1.5,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    gap: 2,
  },
  tabLabel: {
    fontSize: 10,
    letterSpacing: 0.1,
  },
  addShadow: {
    width: 62,
    height: 62,
  },
  addButton: {
    width: 62,
    height: 62,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
