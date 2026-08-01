import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "@hooks/useAppTheme";

type TabIconName = keyof typeof Ionicons.glyphMap;

interface HubGlanceTileProps {
  label: string;
  icon: string;
  index?: number;
  onPress: () => void;
}

/** Pastel “at a glance” tile for hub grids */
export const HubGlanceTile: React.FC<HubGlanceTileProps> = ({
  label,
  icon,
  index = 0,
  onPress
}) => {
  const { theme } = useAppTheme();
  const pastels = [
    theme.colors.pastelBlue,
    theme.colors.pastelOrange,
    theme.colors.pastelPurple,
    theme.colors.pastelGreen
  ];
  const iconName = (icon in Ionicons.glyphMap ? icon : "ellipse-outline") as TabIconName;
  const bg = pastels[index % pastels.length];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.tile, { backgroundColor: bg }, pressed && styles.pressed]}
    >
      <View style={styles.iconWrap}>
        <Ionicons name={iconName} size={28} color={theme.colors.text} />
      </View>
      <Text style={[styles.label, { color: theme.colors.text }]} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  tile: {
    width: "48%",
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 8,
    alignItems: "center",
    marginBottom: 8
  },
  pressed: {
    opacity: 0.9
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.7)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
    lineHeight: 17
  }
});
