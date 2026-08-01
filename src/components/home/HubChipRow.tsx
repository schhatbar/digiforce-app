import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "@hooks/useAppTheme";

export type HubChipId = "all" | "sales" | "work" | "hr";

export interface HubChip {
  id: HubChipId;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}

export const DEFAULT_HUB_CHIPS: HubChip[] = [
  { id: "all", label: "All", icon: "home-outline" },
  { id: "sales", label: "Sales", icon: "trending-up-outline" },
  { id: "work", label: "Work", icon: "briefcase-outline" },
  { id: "hr", label: "HR", icon: "people-outline" }
];

interface HubChipRowProps {
  chips?: HubChip[];
  selectedId: HubChipId;
  onSelect: (id: HubChipId) => void;
}

export const HubChipRow: React.FC<HubChipRowProps> = ({
  chips = DEFAULT_HUB_CHIPS,
  selectedId,
  onSelect
}) => {
  const { theme } = useAppTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {chips.map(chip => {
        const active = chip.id === selectedId;
        return (
          <Pressable
            key={chip.id}
            onPress={() => onSelect(chip.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={chip.label}
            style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
          >
            <View
              style={[
                styles.iconWrap,
                {
                  backgroundColor: active
                    ? theme.colors.primaryLight
                    : theme.colors.surface,
                  borderColor: active
                    ? theme.colors.primaryLight
                    : theme.colors.clayHighlight,
                  ...theme.shadow.clay
                },
                active && {
                  shadowColor: theme.colors.clayShadow,
                  shadowOpacity: 0.22
                }
              ]}
            >
              <Ionicons
                name={chip.icon}
                size={24}
                color={active ? theme.colors.primaryDark : theme.colors.textSecondary}
              />
            </View>
            <Text
              style={[
                styles.label,
                { color: theme.colors.textSecondary },
                active && { fontWeight: "700", color: theme.colors.text }
              ]}
            >
              {chip.label}
            </Text>
            {active ? (
              <View
                style={[
                  styles.pill,
                  { backgroundColor: theme.colors.primary }
                ]}
              />
            ) : (
              <View style={styles.pillSpacer} />
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: 12,
    gap: 12,
    paddingVertical: 4
  },
  chip: {
    alignItems: "center",
    minWidth: 64
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.94
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
    borderTopWidth: 1.5,
    borderLeftWidth: 0.5,
    borderRightWidth: 0.5,
    borderBottomWidth: 0
  },
  label: {
    fontSize: 12,
    fontWeight: "500"
  },
  pill: {
    marginTop: 6,
    height: 6,
    width: 20,
    borderRadius: 999
  },
  pillSpacer: {
    marginTop: 6,
    height: 6
  }
});
