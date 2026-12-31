import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useGlassTheme } from '../theme';
import { GlassSurface } from './glass';
import { useMoneyTrap } from '../db/MoneyTrapContext';
import { BackupError, exportBackupToFile } from '../utils/backup';

const CLOSED_HEAD = require('../assets/mascot-closed.png');
const TEETH_HEAD = require('../assets/mascot-teeth.png');

const INTERVAL_MS = 30000; // Every 30 seconds
const VISIBLE_DURATION_MS = 6000; // Stays out for 6 seconds before hiding back
const CHOMP_TICK_MS = 260; // Alternates mouth closed <-> teeth open

export interface TitlePeekMascotProps {
  /** Increment this counter to manually trigger a peek preview immediately */
  triggerCount?: number;
}

/**
 * Peeks out from behind the "Money Trap" title every 30 seconds at the same
 * scale as the title font, alternating between closed mouth and teeth-showing
 * frames alongside a compact Liquid Glass "Keep data safe · Export" pill.
 */
export function TitlePeekMascot({ triggerCount = 0 }: TitlePeekMascotProps) {
  const { theme } = useGlassTheme();
  const { t } = useMoneyTrap();

  const [isVisible, setIsVisible] = useState(false);
  const [teethOpen, setTeethOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const slideAnim = useRef(new Animated.Value(0)).current; // 0 = hidden behind title, 1 = peeked out
  const wobbleAnim = useRef(new Animated.Value(0)).current;
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chompTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isShowingRef = useRef(false);

  const stopChomp = useCallback(() => {
    if (chompTimerRef.current) {
      clearInterval(chompTimerRef.current);
      chompTimerRef.current = null;
    }
    wobbleAnim.stopAnimation();
    wobbleAnim.setValue(0);
    setTeethOpen(false);
  }, [wobbleAnim]);

  const hidePeek = useCallback(() => {
    if (!isShowingRef.current) return;
    stopChomp();
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 360,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      isShowingRef.current = false;
      setIsVisible(false);
    });
  }, [slideAnim, stopChomp]);

  const triggerPeek = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }

    isShowingRef.current = true;
    setIsVisible(true);
    setTeethOpen(true);

    // Spring out from behind "Money Trap"
    Animated.spring(slideAnim, {
      toValue: 1,
      tension: 68,
      friction: 9,
      useNativeDriver: true,
    }).start();

    // Gentle playful head bob while teeth open & close
    Animated.loop(
      Animated.sequence([
        Animated.timing(wobbleAnim, {
          toValue: 1,
          duration: CHOMP_TICK_MS,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(wobbleAnim, {
          toValue: -1,
          duration: CHOMP_TICK_MS,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();

    if (chompTimerRef.current) clearInterval(chompTimerRef.current);
    chompTimerRef.current = setInterval(() => {
      setTeethOpen((prev) => !prev);
    }, CHOMP_TICK_MS);

    hideTimerRef.current = setTimeout(() => {
      hidePeek();
    }, VISIBLE_DURATION_MS);
  }, [hidePeek, slideAnim, wobbleAnim]);

  // Repeat every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      triggerPeek();
    }, INTERVAL_MS);

    return () => {
      clearInterval(interval);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      stopChomp();
    };
  }, [triggerPeek, stopChomp]);

  // Allow instant preview when user taps the "Money Trap" title
  useEffect(() => {
    if (triggerCount > 0) {
      triggerPeek();
    }
  }, [triggerCount, triggerPeek]);

  const handleExportPress = async () => {
    if (exporting) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setExporting(true);
    try {
      await exportBackupToFile(t.backupShareDialogTitle);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      hidePeek();
    } catch (err) {
      if (err instanceof BackupError && err.code === 'SHARING_UNAVAILABLE') {
        Alert.alert(t.backupErrorTitle, t.backupSharingUnavailableBody);
      } else {
        Alert.alert(t.backupErrorTitle, t.backupGenericErrorBody);
      }
    } finally {
      setExporting(false);
    }
  };

  const translateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-38, 0],
  });

  const scale = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.65, 1],
  });

  const headRotate = wobbleAnim.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-4deg', '4deg'],
  });

  const headBounceY = wobbleAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: [0.5, -1, 0.5],
  });

  return (
    <Animated.View
      pointerEvents={isVisible ? 'auto' : 'none'}
      style={[
        styles.wrapper,
        {
          opacity: slideAnim,
          transform: [{ translateX }, { scale }],
        },
      ]}
    >
      <Pressable
        onPress={handleExportPress}
        accessibilityRole="button"
        accessibilityLabel="Keep data safe, export backup"
        style={styles.pressable}
      >
        {/* Animated Head (same height as Money Trap largeTitle font ~36px) */}
        <Animated.View
          style={[
            styles.headBox,
            {
              transform: [
                { rotate: headRotate },
                { translateY: headBounceY },
              ],
            },
          ]}
        >
          <Image
            source={CLOSED_HEAD}
            style={[styles.headImg, { opacity: teethOpen ? 0 : 1 }]}
            resizeMode="contain"
          />
          <Image
            source={TEETH_HEAD}
            style={[styles.headImg, { opacity: teethOpen ? 1 : 0 }]}
            resizeMode="contain"
          />
        </Animated.View>

        {/* Compact Apple Liquid Glass Export Pill */}
        <GlassSurface
          tone="elevated"
          borderRadius={theme.radii.pill}
          borderColor={theme.colors.accentBorder}
          backgroundColor={theme.colors.accentSoft}
          sheen="subtle"
          topHighlight
          contentStyle={styles.bubbleContent}
        >
          <Ionicons
            name="shield-checkmark-outline"
            size={11}
            color={theme.colors.accent}
          />
          <Text
            numberOfLines={1}
            style={[
              styles.bubbleText,
              { color: theme.colors.textPrimary },
            ]}
          >
            Export
          </Text>
        </GlassSurface>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexShrink: 1,
    zIndex: 1,
    marginLeft: 8,
  },
  pressable: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headBox: {
    width: 22,
    height: 30,
    position: 'relative',
  },
  headImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 22,
    height: 30,
  },
  bubbleContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  bubbleText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
});
