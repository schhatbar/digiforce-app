import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppCard } from "@components/ui/AppCard";
import { MOBILE_MODULE_UNAVAILABLE_MESSAGE } from "@config/mobileMenuConfig";
import { theme } from "@theme/theme";

type TabIconName = keyof typeof Ionicons.glyphMap;

interface MenuModuleCardProps {
  label: string;
  icon: string;
  implemented: boolean;
  onPress?: () => void;
}

export const MenuModuleCard: React.FC<MenuModuleCardProps> = ({
  label,
  icon,
  implemented,
  onPress
}) => {
  const iconName = (icon in Ionicons.glyphMap ? icon : "ellipse-outline") as TabIconName;

  if (implemented) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => [pressed && styles.pressed]}
      >
        <AppCard style={styles.card}>
          <View style={styles.row}>
            <View style={[styles.iconWrap, styles.iconWrapActive]}>
              <Ionicons name={iconName} size={22} color={theme.colors.primary} />
            </View>
            <View style={styles.body}>
              <Text style={styles.label}>{label}</Text>
              <Text style={styles.hint}>Open in mobile app</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
          </View>
        </AppCard>
      </Pressable>
    );
  }

  return (
    <AppCard style={[styles.card, styles.cardPending]}>
      <View style={styles.row}>
        <View style={[styles.iconWrap, styles.iconWrapPending]}>
          <Ionicons name="lock-closed-outline" size={20} color={theme.colors.textSecondary} />
        </View>
        <View style={styles.body}>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.pendingMessage}>{MOBILE_MODULE_UNAVAILABLE_MESSAGE}</Text>
        </View>
      </View>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: theme.spacing(2)
  },
  cardPending: {
    backgroundColor: theme.colors.background,
    borderStyle: "dashed"
  },
  pressed: {
    opacity: 0.92
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.spacing(2)
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center"
  },
  iconWrapActive: {
    backgroundColor: `${theme.colors.primary}14`
  },
  iconWrapPending: {
    backgroundColor: theme.colors.border
  },
  body: {
    flex: 1
  },
  label: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(0.5)
  },
  hint: {
    fontSize: 13,
    color: theme.colors.primary,
    fontWeight: "600"
  },
  pendingMessage: {
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.textSecondary
  }
});
