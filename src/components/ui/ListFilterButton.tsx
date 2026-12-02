import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@theme/theme";

type Props = {
  onPress: () => void;
  activeCount?: number;
  accessibilityLabel?: string;
};

/** Header control on the right. Opens the shared filter sheet. */
export function ListFilterButton({
  onPress,
  activeCount = 0,
  accessibilityLabel = "Open filters"
}: Props) {
  const active = activeCount > 0;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={
        active ? `${accessibilityLabel}, ${activeCount} active` : accessibilityLabel
      }
      hitSlop={8}
      style={[styles.btn, active && styles.btnActive]}
    >
      <Ionicons
        name="options-outline"
        size={20}
        color={active ? theme.colors.primaryDark : theme.colors.textSecondary}
      />
      {active ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{activeCount > 9 ? "9+" : activeCount}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.surface
  },
  btnActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF"
  }
});
