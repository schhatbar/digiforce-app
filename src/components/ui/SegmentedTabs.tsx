import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "@theme/theme";

export interface SegmentedTabOption {
  id: string;
  label: string;
  badge?: number;
}

interface SegmentedTabsProps {
  options: SegmentedTabOption[];
  activeId: string;
  onChange: (id: string) => void;
}

export const SegmentedTabs: React.FC<SegmentedTabsProps> = ({
  options,
  activeId,
  onChange
}) => (
  <View style={styles.wrap}>
    {options.map(opt => {
      const active = opt.id === activeId;
      return (
        <Pressable
          key={opt.id}
          style={[styles.tab, active && styles.tabActive]}
          onPress={() => onChange(opt.id)}
        >
          <Text style={[styles.label, active && styles.labelActive, options.length > 2 && styles.labelCompact]}>
            {opt.label}
          </Text>
          {opt.badge != null && opt.badge > 0 ? (
            <View style={[styles.badge, active && styles.badgeActive]}>
              <Text style={[styles.badgeText, active && styles.badgeTextActive]}>
                {opt.badge}
              </Text>
            </View>
          ) : null}
        </Pressable>
      );
    })}
  </View>
);

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    padding: theme.spacing(1),
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: theme.spacing(1)
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing(1),
    paddingVertical: theme.spacing(2),
    borderRadius: 10
  },
  tabActive: {
    backgroundColor: theme.colors.primary
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.textSecondary
  },
  labelActive: {
    color: "#FFFFFF"
  },
  labelCompact: {
    fontSize: 12
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: theme.colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6
  },
  badgeActive: {
    backgroundColor: "rgba(255,255,255,0.25)"
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.primaryDark
  },
  badgeTextActive: {
    color: "#FFFFFF"
  }
});
