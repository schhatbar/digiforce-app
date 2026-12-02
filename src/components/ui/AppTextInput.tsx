import React, { useRef } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View
} from "react-native";
import { LabelValueRow } from "@components/ui/LabelValueRow";
import { useKeyboardAwareScrollContext } from "@components/ui/KeyboardAwareScrollView";
import { theme } from "@theme/theme";

interface AppTextInputProps extends TextInputProps {
  label: string;
  error?: string;
  /** When false, skips auto-scroll even inside KeyboardAwareScrollView. */
  keyboardAware?: boolean;
  /** Use inside FormFieldStack — parent gap handles spacing. */
  stacked?: boolean;
}

export const AppTextInput: React.FC<AppTextInputProps> = ({
  label,
  error,
  keyboardAware = true,
  stacked = false,
  multiline = false,
  numberOfLines,
  style,
  onFocus,
  editable = true,
  value,
  ...rest
}) => {
  const wrapRef = useRef<View>(null);
  const keyboardScroll = useKeyboardAwareScrollContext();

  if (editable === false) {
    return (
      <View
        style={[styles.container, stacked && styles.containerStacked]}
        accessibilityRole="text"
        accessibilityLabel={`${label}, ${String(value ?? "") || "empty"}`}
      >
        <LabelValueRow label={label} value={value} layout="stacked" isLast />
        {error != null ? <Text style={styles.errorText}>{error}</Text> : null}
      </View>
    );
  }

  const handleFocus: NonNullable<TextInputProps["onFocus"]> = event => {
    if (keyboardAware && keyboardScroll != null) {
      keyboardScroll.onFieldFocus(wrapRef.current, { multiline });
    }
    onFocus?.(event);
  };

  return (
    <View
      ref={wrapRef}
      style={[styles.container, stacked && styles.containerStacked]}
      collapsable={false}
    >
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[
          styles.input,
          multiline && styles.inputMultiline,
          error != null && styles.inputError,
          style
        ]}
        placeholderTextColor={theme.colors.textSecondary}
        multiline={multiline}
        numberOfLines={multiline ? (numberOfLines ?? 5) : numberOfLines}
        textAlignVertical={multiline ? "top" : rest.textAlignVertical}
        onFocus={handleFocus}
        editable={editable}
        value={value}
        {...rest}
      />
      {error != null ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: theme.spacing(4)
  },
  containerStacked: {
    marginBottom: 0
  },
  label: {
    marginBottom: theme.spacing(2),
    color: theme.colors.text,
    fontWeight: "500",
    fontSize: 14
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 8,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(3),
    fontSize: 16,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface
  },
  inputMultiline: {
    minHeight: 132,
    paddingTop: theme.spacing(3),
    lineHeight: 22
  },
  inputError: {
    borderColor: theme.colors.error
  },
  errorText: {
    marginTop: theme.spacing(1),
    color: theme.colors.error,
    fontSize: 12
  }
});
