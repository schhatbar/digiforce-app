import React from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { theme } from "@theme/theme";

export interface FilterChipOption {
  id: string;
  label: string;
}

interface FilterBarProps {
  options: FilterChipOption[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  label?: string;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  options,
  selectedId,
  onSelect,
  label
}) => (
  <View style={styles.container}>
    {label != null && label !== "" ? (
      <Text style={styles.label}>{label}</Text>
    ) : null}
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scroll}
    >
      <Pressable
        style={[
          styles.chip,
          selectedId == null && styles.chipSelected
        ]}
        onPress={() => onSelect(null)}
      >
        <Text
          style={[
            styles.chipText,
            selectedId == null && styles.chipTextSelected
          ]}
        >
          All
        </Text>
      </Pressable>
      {options.map((opt) => {
        const isSelected = selectedId === opt.id;
        return (
          <Pressable
            key={opt.id}
            style={[styles.chip, isSelected && styles.chipSelected]}
            onPress={() => onSelect(opt.id)}
          >
            <Text
              style={[styles.chipText, isSelected && styles.chipTextSelected]}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  </View>
);

const styles = StyleSheet.create({
  container: {
    marginBottom: theme.spacing(2)
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(1)
  },
  scroll: {
    paddingVertical: theme.spacing(1),
    gap: theme.spacing(2)
  },
  chip: {
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    borderRadius: 999,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginRight: theme.spacing(2)
  },
  chipSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary
  },
  chipText: {
    fontSize: 14,
    color: theme.colors.text,
    fontWeight: "500"
  },
  chipTextSelected: {
    color: "#FFFFFF"
  }
});
