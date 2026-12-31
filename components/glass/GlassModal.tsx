import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGlassTheme } from '../../theme';
import { GlassSurface } from './GlassSurface';

export type GlassModalPresentation = 'center' | 'sheet';

export interface GlassModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  presentation?: GlassModalPresentation;
  dismissOnBackdropPress?: boolean;
  showCloseButton?: boolean;
  children?: React.ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
}

export function GlassModal({
  visible,
  onClose,
  title,
  subtitle,
  presentation = 'sheet',
  dismissOnBackdropPress = true,
  showCloseButton = true,
  children,
  contentStyle,
}: GlassModalProps) {
  const { theme } = useGlassTheme();
  const insets = useSafeAreaInsets();
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [rootHeight, setRootHeight] = useState(0);
  const fullHeightRef = useRef(0);

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) =>
      setKeyboardHeight(e.endCoordinates?.height ?? 0)
    );
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardHeight(0));

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
    }
  }, [visible]);

  const handleRootLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const h = e.nativeEvent.layout.height;
      setRootHeight(h);
      if (keyboardHeight === 0 && h > 0) {
        fullHeightRef.current = h;
      }
    },
    [keyboardHeight]
  );

  const keyboardVisible = keyboardHeight > 0;

  const androidWindowShrink =
    Platform.OS === 'android' && fullHeightRef.current > 0 && rootHeight > 0
      ? Math.max(0, fullHeightRef.current - rootHeight)
      : 0;
  const androidExtraBottom =
    Platform.OS === 'android' && keyboardVisible
      ? Math.max(0, keyboardHeight - androidWindowShrink)
      : 0;

  const availableHeight =
    rootHeight > 0
      ? Math.max(
          220,
          rootHeight -
            androidExtraBottom -
            insets.top -
            (keyboardVisible ? 24 : Math.max(insets.bottom, 16) + 24)
        )
      : undefined;

  const handleClose = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (Platform.OS !== 'android' || !visible) return;

    const backSub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleClose();
      return true;
    });

    return () => backSub.remove();
  }, [visible, handleClose]);

  const isSheet = presentation === 'sheet';

  const sheetCard = (
    <View
      style={[
        isSheet
          ? [
              styles.sheetWrapper,
              availableHeight != null ? { maxHeight: availableHeight } : null,
              {
                paddingBottom: keyboardVisible
                  ? 12
                  : Math.max(insets.bottom, 16),
              },
            ]
          : [
              styles.centerWrapper,
              availableHeight != null ? { maxHeight: availableHeight } : null,
            ],
        theme.shadows.modal,
      ]}
    >
      <GlassSurface
        tone="elevated"
        borderRadius={theme.radii.xl}
        borderColor={theme.colors.specularBorderStrong}
        sheen="elevated"
        topHighlight
        bottomHighlight
        innerBevel
        style={styles.surface}
        contentStyle={[styles.inner, contentStyle]}
      >
        {isSheet && (
          <View style={styles.grabberRow}>
            <View
              style={[
                styles.grabber,
                {
                  backgroundColor: theme.isDark
                    ? 'rgba(255, 255, 255, 0.30)'
                    : 'rgba(15, 23, 42, 0.18)',
                },
              ]}
            />
          </View>
        )}

        {(title || subtitle || showCloseButton) && (
          <View style={styles.header}>
            <View style={styles.headerText}>
              {title ? (
                <Text
                  style={[
                    theme.typography.title2,
                    { color: theme.colors.textPrimary },
                  ]}
                >
                  {title}
                </Text>
              ) : null}
              {subtitle ? (
                <Text
                  style={[
                    theme.typography.callout,
                    styles.subtitle,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {subtitle}
                </Text>
              ) : null}
            </View>

            {showCloseButton && (
              <Pressable onPress={handleClose} hitSlop={10}>
                <GlassSurface
                  tone="subtle"
                  borderRadius={16}
                  borderColor={theme.colors.specularBorder}
                  sheen="subtle"
                  topHighlight
                  contentStyle={styles.closeButton}
                >
                  <Ionicons
                    name="close"
                    size={17}
                    color={theme.colors.textSecondary}
                  />
                </GlassSurface>
              </Pressable>
            )}
          </View>
        )}

        {children}
      </GlassSurface>
    </View>
  );

  const modalBody = (
    <View style={styles.root} onLayout={handleRootLayout}>
      {/* Frosted full-screen Gaussian backdrop */}
      <BlurView
        intensity={theme.blur.modalBackdrop}
        tint={theme.blurTint}
        blurMethod={Platform.OS === 'android' ? 'dimezisBlurView' : 'none'}
        blurReductionFactor={Platform.OS === 'android' ? 3 : undefined}
        style={StyleSheet.absoluteFill}
      />
      <Pressable
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: theme.colors.backdropTint },
        ]}
        onPress={dismissOnBackdropPress ? handleClose : undefined}
      />

      {Platform.OS === 'ios' ? (
        <KeyboardAvoidingView
          behavior="padding"
          style={[
            styles.avoidingView,
            { paddingTop: insets.top + 12 },
            isSheet ? styles.sheetAlign : styles.centerAlign,
          ]}
          pointerEvents="box-none"
        >
          {sheetCard}
        </KeyboardAvoidingView>
      ) : (
        <View
          style={[
            styles.avoidingView,
            {
              paddingTop: insets.top + 12,
              paddingBottom: androidExtraBottom,
            },
            isSheet ? styles.sheetAlign : styles.centerAlign,
          ]}
          pointerEvents="box-none"
        >
          {sheetCard}
        </View>
      )}
    </View>
  );

  if (Platform.OS === 'android') {
    if (!visible) return null;
    return (
      <View style={[StyleSheet.absoluteFill, styles.androidOverlay]}>
        {modalBody}
      </View>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType={isSheet ? 'slide' : 'fade'}
      onRequestClose={handleClose}
    >
      {modalBody}
    </Modal>
  );
}

const styles = StyleSheet.create({
  androidOverlay: {
    zIndex: 9999,
    elevation: 24,
  },
  root: {
    flex: 1,
  },
  avoidingView: {
    flex: 1,
  },
  sheetAlign: {
    justifyContent: 'flex-end',
    paddingHorizontal: 12,
  },
  centerAlign: {
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  sheetWrapper: {
    width: '100%',
    maxHeight: '100%',
    flexShrink: 1,
  },
  centerWrapper: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '100%',
    flexShrink: 1,
    alignSelf: 'center',
  },
  surface: {
    flexShrink: 1,
  },
  inner: {
    padding: 20,
    flexShrink: 1,
  },
  grabberRow: {
    alignItems: 'center',
    marginTop: -6,
    marginBottom: 12,
  },
  grabber: {
    width: 40,
    height: 4.5,
    borderRadius: 999,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  subtitle: {
    marginTop: 4,
  },
  closeButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
