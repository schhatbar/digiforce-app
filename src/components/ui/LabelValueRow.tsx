import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "@theme/theme";

interface LabelValueRowProps {
  label: string;
  value: string;
  isLast?: boolean;
  onValuePress?: () => void;
}

/** Read-only label + value row (no input-style box). */
export const LabelValueRow: React.FC<LabelValueRowProps> = ({
  label,
  value,
  isLast = false,
  onValuePress
}) => {
  const canPress = onValuePress != null && value !== "—" && value.trim() !== "";

  const valueNode = canPress ? (
    <Pressable
      style={styles.valuePressable}
      onPress={onValuePress}
      accessibilityRole="link"
      accessibilityLabel={`Phone actions for ${value}`}
      hitSlop={8}
    >
      <Text style={[styles.value, styles.valueLink]}>{value}</Text>
    </Pressable>
  ) : (
    <Text style={[styles.value, styles.valueFlex]}>{value}</Text>
  );

  return (
    <View style={[styles.row, !isLast && styles.rowBorder]}>
      <Text style={styles.label}>{label}</Text>
      {valueNode}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: theme.spacing(3),
    paddingVertical: theme.spacing(2.5)
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border
  },
  label: {
    flexShrink: 0,
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.3,
    paddingTop: 2
  },
  value: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
    color: theme.colors.text,
    textAlign: "right"
  },
  valuePressable: {
    flex: 1,
    alignItems: "flex-end"
  },
  valueFlex: {
    flex: 1
  },
  valueLink: {
    color: theme.colors.primary,
    textDecorationLine: "underline"
  }
});
