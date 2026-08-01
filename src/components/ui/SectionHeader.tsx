import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "@theme/theme";

interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onActionPress?: () => void;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  actionLabel,
  onActionPress
}) => {
  return (
    <View style={styles.row}>
      <Text style={styles.title}>{title}</Text>
      {actionLabel != null && actionLabel !== "" && onActionPress != null ? (
        <Pressable
          onPress={onActionPress}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          hitSlop={8}
        >
          <Text style={styles.action}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: theme.spacing(2)
  },
  title: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.sectionLabel,
    textTransform: "uppercase",
    letterSpacing: 0.6
  },
  action: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.link
  }
});
