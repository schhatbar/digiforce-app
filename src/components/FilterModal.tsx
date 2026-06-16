import React from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View
} from "react-native";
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
  <Modal
    visible={visible}
    transparent
    animationType="slide"
    onRequestClose={onClose}
  >
    <Pressable style={styles.overlay} onPress={onClose}>
      <View style={styles.sheet}>
        <View style={styles.header}>
          <Text style={styles.title}>{title}</Text>
          <Pressable onPress={onClose} hitSlop={12}>
            <Text style={styles.close}>Done</Text>
          </Pressable>
        </View>
        <Pressable
          style={[styles.option, selectedId == null && styles.optionSelected]}
          onPress={() => onSelect(null)}
        >
          <Text
            style={[
              styles.optionText,
              selectedId == null && styles.optionTextSelected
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
              style={[styles.option, isSelected && styles.optionSelected]}
              onPress={() => onSelect(opt.id)}
            >
              <Text
                style={[
                  styles.optionText,
                  isSelected && styles.optionTextSelected
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Pressable>
  </Modal>
);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end"
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: theme.spacing(4),
    paddingBottom: theme.spacing(6)
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing(3)
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: theme.colors.text
  },
  close: {
    fontSize: 16,
    color: theme.colors.primary,
    fontWeight: "600"
  },
  option: {
    paddingVertical: theme.spacing(3),
    paddingHorizontal: theme.spacing(3),
    borderRadius: 8,
    marginBottom: theme.spacing(1)
  },
  optionSelected: {
    backgroundColor: theme.colors.primary
  },
  optionText: {
    fontSize: 16,
    color: theme.colors.text
  },
  optionTextSelected: {
    color: "#FFFFFF",
    fontWeight: "600"
  }
});
