import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@theme/theme";

type ProfileActionVariant = "default" | "danger";

interface ProfileActionRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  hint?: string;
  onPress: () => void;
  variant?: ProfileActionVariant;
  disabled?: boolean;
  loading?: boolean;
}

export const ProfileActionRow: React.FC<ProfileActionRowProps> = ({
  icon,
  label,
  hint,
  onPress,
  variant = "default",
  disabled = false,
  loading = false
}) => {
  const isDanger = variant === "danger";
  const accent = isDanger ? theme.colors.error : theme.colors.primary;
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.row,
        isDanger && styles.rowDanger,
        pressed && !isDisabled && styles.rowPressed,
        isDisabled && styles.rowDisabled
      ]}
    >
      <View style={[styles.iconWrap, { backgroundColor: isDanger ? theme.colors.errorSurface : theme.colors.primaryLight }]}>
        <Ionicons name={icon} size={20} color={accent} />
      </View>
      <View style={styles.body}>
        <Text style={[styles.label, isDanger && styles.labelDanger]}>{label}</Text>
        {hint != null && hint !== "" ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
      <Ionicons
        name={loading ? "hourglass-outline" : "chevron-forward"}
        size={20}
        color={isDanger ? theme.colors.error : theme.colors.textSecondary}
      />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(3),
    backgroundColor: theme.colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing(3),
    marginBottom: theme.spacing(2)
  },
  rowDanger: {
    borderColor: `${theme.colors.error}33`
  },
  rowPressed: {
    opacity: 0.92
  },
  rowDisabled: {
    opacity: 0.55
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center"
  },
  body: {
    flex: 1
  },
  label: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text
  },
  labelDanger: {
    color: theme.colors.error
  },
  hint: {
    marginTop: 2,
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.textSecondary
  }
});
