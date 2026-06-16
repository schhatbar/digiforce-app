import React from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View
} from "react-native";
import { theme } from "@theme/theme";

interface AppTextInputProps extends TextInputProps {
  label: string;
  error?: string;
}

export const AppTextInput: React.FC<AppTextInputProps> = ({
  label,
  error,
  ...rest
}) => {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, error && styles.inputError]}
        placeholderTextColor={theme.colors.textSecondary}
        {...rest}
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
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

