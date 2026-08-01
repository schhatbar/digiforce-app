import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@theme/theme";

type TabIconName = keyof typeof Ionicons.glyphMap;

interface DrawerMenuRowProps {
  icon: string;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  expandable?: boolean;
  expanded?: boolean;
  disabled?: boolean;
  danger?: boolean;
  showDivider?: boolean;
}

export const DrawerMenuRow: React.FC<DrawerMenuRowProps> = ({
  icon,
  title,
  subtitle,
  onPress,
  expandable = false,
  expanded = false,
  disabled = false,
  danger = false,
  showDivider = true
}) => {
  const iconName = (icon in Ionicons.glyphMap ? icon : "ellipse-outline") as TabIconName;
  const chevron = expandable
    ? expanded
      ? "chevron-up"
      : "chevron-down"
    : onPress != null && !disabled
      ? "chevron-forward"
      : undefined;

  return (
    <View>
      <Pressable
        onPress={disabled ? undefined : onPress}
        disabled={disabled || onPress == null}
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ disabled, expanded: expandable ? expanded : undefined }}
        style={({ pressed }) => [
          styles.row,
          pressed && !disabled && styles.pressed,
          disabled && styles.disabled
        ]}
      >
        <View style={styles.iconWrap}>
          <Ionicons
            name={iconName}
            size={22}
            color={danger ? theme.colors.error : theme.colors.text}
          />
        </View>
        <View style={styles.body}>
          <Text style={[styles.title, danger && styles.titleDanger]} numberOfLines={1}>
            {title}
          </Text>
          {subtitle != null && subtitle !== "" ? (
            <Text style={styles.subtitle} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {chevron != null ? (
          <Ionicons name={chevron} size={18} color={theme.colors.textSecondary} />
        ) : null}
      </Pressable>
      {showDivider ? <View style={styles.divider} /> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: theme.spacing(3.5),
    paddingHorizontal: theme.spacing(4),
    gap: theme.spacing(3)
  },
  pressed: {
    backgroundColor: theme.colors.chipInactiveBg
  },
  disabled: {
    opacity: 0.55
  },
  iconWrap: {
    width: 28,
    alignItems: "center"
  },
  body: {
    flex: 1,
    minWidth: 0
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.text
  },
  titleDanger: {
    color: theme.colors.error
  },
  subtitle: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 16,
    color: theme.colors.textSecondary
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: theme.colors.border,
    marginLeft: theme.spacing(4) + 28 + theme.spacing(3)
  }
});
