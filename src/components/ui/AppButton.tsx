import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle
} from "react-native";
import { theme } from "@theme/theme";

interface AppButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "primary" | "outline";
  style?: StyleProp<ViewStyle>;
}

export const AppButton: React.FC<AppButtonProps> = ({
  label,
  onPress,
  disabled,
  loading,
  variant = "primary",
  style
}) => {
  const isDisabled = disabled || loading;
  const isOutline = variant === "outline";
  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        isOutline && styles.buttonOutline,
        pressed && !isDisabled && (isOutline ? styles.buttonOutlinePressed : styles.buttonPressed),
        isDisabled && styles.buttonDisabled,
        style
      ]}
      onPress={onPress}
      disabled={isDisabled}
    >
      {loading ? (
        <ActivityIndicator color={isOutline ? theme.colors.primary : "#FFFFFF"} />
      ) : (
        <Text style={[styles.label, isOutline && styles.labelOutline]}>{label}</Text>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing(3),
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center"
  },
  buttonPressed: {
    backgroundColor: theme.colors.primaryDark
  },
  buttonOutline: {
    backgroundColor: theme.colors.surface,
    borderWidth: 2,
    borderColor: theme.colors.primary
  },
  buttonOutlinePressed: {
    backgroundColor: theme.colors.primaryLight
  },
  buttonDisabled: {
    opacity: 0.6
  },
  label: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 16
  },
  labelOutline: {
    color: theme.colors.primary
  }
});

