import React, { forwardRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useGlassTheme } from '../../theme';

export interface GlassInputProps extends TextInputProps {
  label?: string;
  helperText?: string;
  error?: string;
  leftIcon?: keyof typeof Ionicons.glyphMap | React.ReactNode;
  rightIcon?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  inputWrapperStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
}

export const GlassInput = forwardRef<
  React.ComponentRef<typeof TextInput>,
  GlassInputProps
>(function GlassInput(
  {
    label,
    helperText,
    error,
    leftIcon,
    rightIcon,
    containerStyle,
    inputWrapperStyle,
    inputStyle,
    onFocus,
    onBlur,
    multiline,
    editable = true,
    ...rest
  },
  ref
) {
  const { theme } = useGlassTheme();
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? theme.colors.dangerBorder
    : focused
    ? theme.colors.accentBorder
    : theme.colors.specularBorder;

  const renderLeftIcon = () => {
    if (!leftIcon) return null;
    if (typeof leftIcon === 'string') {
      return (
        <Ionicons
          name={leftIcon as keyof typeof Ionicons.glyphMap}
          size={18}
          color={
            error
              ? theme.colors.danger
              : focused
              ? theme.colors.accent
              : theme.colors.textTertiary
          }
          style={styles.leftIcon}
        />
      );
    }
    return <View style={styles.leftIcon}>{leftIcon}</View>;
  };

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <Text
          style={[
            styles.label,
            { color: error ? theme.colors.danger : theme.colors.textSecondary },
          ]}
        >
          {label}
        </Text>
      ) : null}

      <View
        style={[
          styles.inputBox,
          styles.inputRow,
          multiline && styles.multilineRow,
          {
            borderRadius: theme.radii.md,
            backgroundColor: theme.colors.glassFillInput,
            borderColor,
          },
          !editable && styles.disabled,
          inputWrapperStyle,
        ]}
      >
        {renderLeftIcon()}
        <TextInput
          ref={ref}
          editable={editable}
          multiline={multiline}
          placeholderTextColor={theme.colors.placeholder}
          selectionColor={theme.colors.accent}
          keyboardAppearance={theme.isDark ? 'dark' : 'light'}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[
            styles.input,
            multiline && styles.multilineInput,
            { color: theme.colors.textPrimary },
            inputStyle,
          ]}
          {...rest}
        />
        {rightIcon ? <View style={styles.rightIcon}>{rightIcon}</View> : null}
      </View>

      {error ? (
        <Text style={[styles.helper, { color: theme.colors.danger }]}>
          {error}
        </Text>
      ) : helperText ? (
        <Text style={[styles.helper, { color: theme.colors.textTertiary }]}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
    marginLeft: 4,
    letterSpacing: -0.1,
  },
  inputBox: {
    borderWidth: StyleSheet.hairlineWidth * 2,
    overflow: 'hidden',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 50,
    paddingHorizontal: 14,
  },
  multilineRow: {
    alignItems: 'flex-start',
    paddingVertical: 12,
  },
  leftIcon: {
    marginRight: 10,
  },
  rightIcon: {
    marginLeft: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '400',
    paddingVertical: 12,
  },
  multilineInput: {
    minHeight: 84,
    textAlignVertical: 'top',
    paddingVertical: 0,
  },
  helper: {
    fontSize: 12,
    marginTop: 5,
    marginLeft: 4,
  },
  disabled: {
    opacity: 0.55,
  },
});
