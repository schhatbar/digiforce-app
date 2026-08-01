import React, { useMemo } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type ViewStyle
} from "react-native";
import { useAppTheme } from "@hooks/useAppTheme";

interface AppButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "primary" | "outline" | "dark";
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}

export const AppButton: React.FC<AppButtonProps> = ({
  label,
  onPress,
  disabled,
  loading,
  variant = "primary",
  style,
  compact = false
}) => {
  const { theme } = useAppTheme();
  const isDisabled = disabled || loading;
  const isOutline = variant === "outline";
  const isDark = variant === "dark";

  const styles = useMemo(
    () =>
      StyleSheet.create({
        button: {
          backgroundColor: theme.colors.primary,
          paddingVertical: theme.spacing(3),
          borderRadius: theme.radius.pill,
          alignItems: "center",
          justifyContent: "center"
        },
        buttonCompact: {
          paddingVertical: theme.spacing(2),
          paddingHorizontal: theme.spacing(4),
          alignSelf: "flex-start"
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
        buttonDark: {
          backgroundColor: theme.colors.heroCta
        },
        buttonDarkPressed: {
          backgroundColor: "#000000"
        },
        buttonDisabled: {
          opacity: 0.6
        },
        label: {
          color: "#FFFFFF",
          fontWeight: "600",
          fontSize: 16
        },
        labelCompact: {
          fontSize: 14
        },
        labelOutline: {
          color: theme.colors.primary
        }
      }),
    [theme]
  );

  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        isOutline && styles.buttonOutline,
        isDark && styles.buttonDark,
        pressed &&
          !isDisabled &&
          (isOutline
            ? styles.buttonOutlinePressed
            : isDark
              ? styles.buttonDarkPressed
              : styles.buttonPressed),
        isDisabled && styles.buttonDisabled,
        style
      ]}
      onPress={onPress}
      disabled={isDisabled}
    >
      {loading ? (
        <ActivityIndicator color={isOutline ? theme.colors.primary : "#FFFFFF"} />
      ) : (
        <Text
          style={[
            styles.label,
            compact && styles.labelCompact,
            isOutline && styles.labelOutline
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
};
