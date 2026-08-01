import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "@hooks/useAppTheme";

type TabIconName = keyof typeof Ionicons.glyphMap;

interface ProductTileProps {
  label: string;
  icon: string;
  locked?: boolean;
  onPress?: () => void;
}

/** Compact 3-column shortcut tile — clay inflated */
export const ProductTile: React.FC<ProductTileProps> = ({
  label,
  icon,
  locked = false,
  onPress
}) => {
  const { theme } = useAppTheme();
  const iconName = (icon in Ionicons.glyphMap ? icon : "ellipse-outline") as TabIconName;

  return (
    <Pressable
      onPress={locked ? undefined : onPress}
      disabled={locked || onPress == null}
      accessibilityRole="button"
      accessibilityLabel={locked ? `${label}, not available on mobile` : label}
      style={({ pressed }) => [
        styles.tile,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.clayHighlight,
          borderRadius: theme.radius.xl,
          ...theme.shadow.clay
        },
        pressed && !locked && styles.pressed
      ]}
    >
      <View
        style={[
          styles.iconWrap,
          {
            backgroundColor: locked
              ? theme.colors.chipInactiveBg
              : theme.colors.primaryLight,
            borderColor: theme.colors.clayHighlight
          }
        ]}
      >
        <Ionicons
          name={locked ? "lock-closed-outline" : iconName}
          size={22}
          color={locked ? theme.colors.textSecondary : theme.colors.primary}
        />
      </View>
      <Text
        style={[
          styles.label,
          { color: locked ? theme.colors.textSecondary : theme.colors.text }
        ]}
        numberOfLines={2}
      >
        {label}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  tile: {
    width: "31%",
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: "center",
    borderTopWidth: 1.5,
    borderLeftWidth: 0.5,
    borderRightWidth: 0.5,
    borderBottomWidth: 0
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.94
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
    borderTopWidth: 1
  },
  label: {
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
    lineHeight: 14
  }
});
