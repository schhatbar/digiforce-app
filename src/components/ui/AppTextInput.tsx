import React, { useRef } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View
} from "react-native";
import { useKeyboardAwareScrollContext } from "@components/ui/KeyboardAwareScrollView";
import { theme } from "@theme/theme";

interface AppTextInputProps extends TextInputProps {
  label: string;
  error?: string;
  /** When false, skips auto-scroll even inside KeyboardAwareScrollView. */
  keyboardAware?: boolean;
}

export const AppTextInput: React.FC<AppTextInputProps> = ({
  label,
  error,
  keyboardAware = true,
  onFocus,
  ...rest
}) => {
  const wrapRef = useRef<View>(null);
  const keyboardScroll = useKeyboardAwareScrollContext();

  const handleFocus: NonNullable<TextInputProps["onFocus"]> = event => {
    if (keyboardAware && keyboardScroll != null) {
      keyboardScroll.onFieldFocus(wrapRef.current);
    }
    onFocus?.(event);
  };

  return (
    <View ref={wrapRef} style={styles.container} collapsable={false}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, error != null && styles.inputError]}
        placeholderTextColor={theme.colors.textSecondary}
        onFocus={handleFocus}
        {...rest}
      />
      {error != null ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: theme.spacing(3)
  },
  label: {
    marginBottom: theme.spacing(1),
    color: theme.colors.text,
    fontWeight: "500",
    fontSize: 14
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 8,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    fontSize: 16,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface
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

