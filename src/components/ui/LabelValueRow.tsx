import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { displayText } from "@utils/displayValue";
import { theme } from "@theme/theme";

interface LabelValueRowProps {
  label: string;
  value?: string | null | unknown;
  isLast?: boolean;
  onValuePress?: () => void;
  /** inline = lead/client detail row; stacked = form read-only (no input box). */
  layout?: "inline" | "stacked";
}

/** Read-only label + value (no input-style box). */
export const LabelValueRow: React.FC<LabelValueRowProps> = ({
  label,
  value,
  isLast = false,
  onValuePress,
  layout = "inline"
}) => {
  const text = displayText(value);
  const canPress = onValuePress != null && text !== "—";
  const stacked = layout === "stacked";

  const valueNode = canPress ? (
    <Pressable
      style={stacked ? styles.stackedValuePressable : styles.valuePressable}
      onPress={onValuePress}
      accessibilityRole="link"
      accessibilityLabel={`${label}: ${text}`}
      hitSlop={8}
    >
      <Text style={[styles.value, stacked && styles.stackedValue, styles.valueLink]}>{text}</Text>
    </Pressable>
  ) : (
    <Text style={[styles.value, stacked ? styles.stackedValue : styles.valueFlex]}>{text}</Text>
  );

  return (
    <View
      style={[
        stacked ? styles.stacked : styles.row,
        !isLast && (stacked ? styles.stackedGap : styles.rowBorder)
      ]}
    >
      <Text style={[styles.label, stacked && styles.stackedLabel]}>{label}</Text>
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
  stacked: {
    alignItems: "stretch"
  },
  stackedGap: {
    marginBottom: theme.spacing(3)
  },
  stackedLabel: {
    paddingTop: 0,
    marginBottom: theme.spacing(0.5)
  },
  stackedValue: {
    flex: 0,
    textAlign: "left",
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "500"
  },
  stackedValuePressable: {
    alignSelf: "flex-start"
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
