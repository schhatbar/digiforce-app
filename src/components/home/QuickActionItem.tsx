import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "@hooks/useAppTheme";

type TabIconName = keyof typeof Ionicons.glyphMap;

interface QuickActionItemProps {
  label: string;
  icon: string;
  onPress: () => void;
}

export const QuickActionItem: React.FC<QuickActionItemProps> = ({
  label,
  icon,
  onPress
}) => {
  const { theme } = useAppTheme();
  const iconName = (icon in Ionicons.glyphMap ? icon : "ellipse-outline") as TabIconName;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
    >
      <View
        style={[
          styles.circle,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.clayHighlight,
            ...theme.shadow.clay
          }
        ]}
      >
        <Ionicons name={iconName} size={24} color={theme.colors.primaryDark} />
      </View>
      <Text style={[styles.label, { color: theme.colors.text }]} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  item: {
    width: "25%",
    alignItems: "center",
    paddingHorizontal: 4,
    marginBottom: 16
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.94
  },
  circle: {
    width: 56,
    height: 56,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
    borderTopWidth: 1.5,
    borderLeftWidth: 0.5,
    borderRightWidth: 0.5,
    borderBottomWidth: 0
  },
  label: {
    fontSize: 11,
    fontWeight: "500",
    textAlign: "center",
    lineHeight: 14
  }
});
