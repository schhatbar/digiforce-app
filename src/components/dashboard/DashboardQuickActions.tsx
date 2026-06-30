import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { ModulePalette } from "@config/dashboardPalette";
import { theme } from "@theme/theme";

export interface DashboardQuickActionItem {
  id: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}

interface DashboardQuickActionsProps {
  title?: string;
  actions: DashboardQuickActionItem[];
  palette: ModulePalette;
}

export const DashboardQuickActions: React.FC<DashboardQuickActionsProps> = ({
  title = "Quick actions",
  actions,
  palette
}) => {
  if (actions.length === 0) return null;

  return (
    <View style={styles.section}>
      <Text style={styles.sectionLabel}>{title}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {actions.map(action => (
          <Pressable
            key={action.id}
            style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}
            onPress={action.onPress}
          >
            <View style={[styles.iconWrap, { backgroundColor: `${palette.primary}14` }]}>
              <Ionicons name={action.icon} size={18} color={palette.primary} />
            </View>
            <Text style={styles.label}>{action.label}</Text>
            <Ionicons name="chevron-forward" size={16} color={theme.colors.textSecondary} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    marginBottom: theme.spacing(3)
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: theme.spacing(2)
  },
  row: {
    gap: theme.spacing(2),
    paddingRight: theme.spacing(1)
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(2),
    backgroundColor: theme.colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: theme.spacing(2.5),
    paddingHorizontal: theme.spacing(3),
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 1
  },
  chipPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }]
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center"
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.text
  }
});
