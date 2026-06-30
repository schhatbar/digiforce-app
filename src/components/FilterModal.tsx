import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { BottomSheetModal, bottomSheetOptionStyles } from "@components/ui/BottomSheetModal";
import { theme } from "@theme/theme";
import type { FilterChipOption } from "./FilterBar";

interface FilterModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  options: FilterChipOption[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

export const FilterModal: React.FC<FilterModalProps> = ({
  visible,
  onClose,
  title,
  options,
  selectedId,
  onSelect
}) => (
  <BottomSheetModal
    visible={visible}
    onClose={onClose}
    title={title}
    scrollable
    headerRight={
      <Pressable onPress={onClose} hitSlop={12}>
        <Text style={styles.done}>Done</Text>
      </Pressable>
    }
  >
    <Pressable
      style={[
        bottomSheetOptionStyles.option,
        selectedId == null && bottomSheetOptionStyles.optionSelected
      ]}
      onPress={() => onSelect(null)}
    >
      <Text
        style={[
          bottomSheetOptionStyles.optionText,
          selectedId == null && bottomSheetOptionStyles.optionTextSelected
        ]}
      >
        All
      </Text>
    </Pressable>
    {options.map(opt => {
      const isSelected = selectedId === opt.id;
      return (
        <Pressable
          key={opt.id}
          style={[bottomSheetOptionStyles.option, isSelected && bottomSheetOptionStyles.optionSelected]}
          onPress={() => onSelect(opt.id)}
        >
          <Text
            style={[
              bottomSheetOptionStyles.optionText,
              isSelected && bottomSheetOptionStyles.optionTextSelected
            ]}
          >
            {opt.label}
          </Text>
        </Pressable>
      );
    })}
  </BottomSheetModal>
);

const styles = StyleSheet.create({
  done: {
    fontSize: 16,
    color: theme.colors.primary,
    fontWeight: "600"
  }
});
