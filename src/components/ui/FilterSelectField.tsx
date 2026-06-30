import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BottomSheetModal, bottomSheetOptionStyles } from "@components/ui/BottomSheetModal";
import { theme } from "@theme/theme";

export interface FilterSelectOption {
  id: string;
  label: string;
}

interface FilterSelectFieldProps {
  label: string;
  options: FilterSelectOption[];
  value: string | null;
  onChange: (id: string | null) => void;
  allLabel?: string;
  disabled?: boolean;
}

export const FilterSelectField: React.FC<FilterSelectFieldProps> = ({
  label,
  options,
  value,
  onChange,
  allLabel = "All",
  disabled = false
}) => {
  const [visible, setVisible] = useState(false);

  const displayLabel = useMemo(() => {
    if (value == null || value === "") return allLabel;
    return options.find(opt => opt.id === value)?.label ?? allLabel;
  }, [allLabel, options, value]);

  const open = () => {
    if (!disabled) setVisible(true);
  };

  const close = () => setVisible(false);

  const handleSelect = (id: string | null) => {
    onChange(id);
    close();
  };

  return (
    <>
      <View style={styles.wrap}>
        <Text style={styles.label}>{label}</Text>
        <Pressable
          style={[styles.trigger, disabled && styles.triggerDisabled]}
          onPress={open}
          disabled={disabled}
        >
          <Text style={styles.triggerText} numberOfLines={1}>
            {displayLabel}
          </Text>
          <Ionicons name="chevron-down" size={18} color={theme.colors.textSecondary} />
        </Pressable>
      </View>

      <BottomSheetModal visible={visible} onClose={close} title={label} scrollable maxHeight="70%">
        <Pressable
          style={[bottomSheetOptionStyles.option, value == null && bottomSheetOptionStyles.optionSelected]}
          onPress={() => handleSelect(null)}
        >
          <Text
            style={[
              bottomSheetOptionStyles.optionText,
              value == null && bottomSheetOptionStyles.optionTextSelected
            ]}
          >
            {allLabel}
          </Text>
        </Pressable>
        {options.map(opt => {
          const selected = value === opt.id;
          return (
            <Pressable
              key={opt.id}
              style={[bottomSheetOptionStyles.option, selected && bottomSheetOptionStyles.optionSelected]}
              onPress={() => handleSelect(opt.id)}
            >
              <Text
                style={[
                  bottomSheetOptionStyles.optionText,
                  selected && bottomSheetOptionStyles.optionTextSelected
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </BottomSheetModal>
    </>
  );
};

const styles = StyleSheet.create({
  wrap: {
    marginBottom: theme.spacing(3)
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(2)
  },
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 10,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(3),
    backgroundColor: theme.colors.surface,
    gap: theme.spacing(2)
  },
  triggerDisabled: {
    opacity: 0.6
  },
  triggerText: {
    flex: 1,
    fontSize: 16,
    color: theme.colors.text,
    fontWeight: "500"
  }
});
