import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@theme/theme";

interface FloatingActionButtonProps {
  label: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  bottom?: number;
}

export const FloatingActionButton: React.FC<FloatingActionButtonProps> = ({
  label,
  onPress,
  icon = "add",
  bottom = theme.spacing(4)
}) => (
  <Pressable
    style={({ pressed }) => [styles.fab, { bottom }, pressed && styles.fabPressed]}
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={label}
  >
    <View style={styles.inner}>
      <Ionicons name={icon} size={22} color="#FFFFFF" />
      <Text style={styles.label}>{label}</Text>
    </View>
  </Pressable>
);

const styles = StyleSheet.create({
  fab: {
    position: "absolute",
    right: theme.spacing(4),
    borderRadius: 999,
    backgroundColor: theme.colors.primary,
    shadowColor: "#047857",
    shadowOpacity: 0.35,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 12,
    elevation: 8
  },
  fabPressed: {
    backgroundColor: theme.colors.primaryDark,
    transform: [{ scale: 0.98 }]
  },
  inner: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(2),
    paddingHorizontal: theme.spacing(4),
    paddingVertical: theme.spacing(3)
  },
  label: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 15
  }
});
