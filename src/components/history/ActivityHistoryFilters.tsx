import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "@theme/theme";

export type HistoryFilterChip = { id: string; label: string };

interface ActivityHistoryFiltersProps {
  filters: HistoryFilterChip[];
  value: string;
  onChange: (id: string) => void;
}

export const ActivityHistoryFilters: React.FC<ActivityHistoryFiltersProps> = ({
  filters,
  value,
  onChange
}) => {
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {filters.map(f => {
        const active = value === f.id;
        return (
          <Pressable
            key={f.id}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => onChange(f.id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{f.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(3)
  },
  chip: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    backgroundColor: theme.colors.surface
  },
  chipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary
  },
  chipText: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.text
  },
  chipTextActive: {
    color: "#FFFFFF"
  }
});
