import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BottomSheetModal, bottomSheetOptionStyles } from "@components/ui/BottomSheetModal";
import { theme } from "@theme/theme";

export interface FilterSearchSelectOption {
  id: string;
  label: string;
}

interface FilterSearchSelectFieldProps {
  label: string;
  options: FilterSearchSelectOption[];
  value: string | null;
  onChange: (id: string | null) => void;
  allLabel?: string;
  disabled?: boolean;
  searchPlaceholder?: string;
  /** Allow applying typed text even when it does not match a master option. */
  allowFreeText?: boolean;
}

export const FilterSearchSelectField: React.FC<FilterSearchSelectFieldProps> = ({
  label,
  options,
  value,
  onChange,
  allLabel = "All",
  disabled = false,
  searchPlaceholder = "Search…",
  allowFreeText = true
}) => {
  const [visible, setVisible] = useState(false);
  const [search, setSearch] = useState("");

  const displayLabel = useMemo(() => {
    if (value == null || value === "") return allLabel;
    return options.find(opt => opt.id === value)?.label ?? value;
  }, [allLabel, options, value]);

  const filteredOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      opt =>
        opt.label.toLowerCase().includes(q) ||
        opt.id.toLowerCase().includes(q)
    );
  }, [options, search]);

  const open = () => {
    if (!disabled) {
      setSearch(value ?? "");
      setVisible(true);
    }
  };

  const close = () => {
    setVisible(false);
    setSearch("");
  };

  const handleSelect = (id: string | null) => {
    onChange(id);
    close();
  };

  const applyTypedSearch = () => {
    const typed = search.trim();
    if (!typed) {
      handleSelect(null);
      return;
    }
    const exact = options.find(
      opt =>
        opt.id.toLowerCase() === typed.toLowerCase() ||
        opt.label.toLowerCase() === typed.toLowerCase()
    );
    handleSelect(exact?.id ?? (allowFreeText ? typed : null));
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

      <BottomSheetModal visible={visible} onClose={close} title={label} scrollable maxHeight="75%">
        <View style={styles.searchRow}>
          <Ionicons name="search" size={18} color={theme.colors.textSecondary} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder={searchPlaceholder}
            placeholderTextColor={theme.colors.textSecondary}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={applyTypedSearch}
          />
          {search.length > 0 ? (
            <Pressable onPress={() => setSearch("")} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={theme.colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>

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

        {filteredOptions.map(opt => {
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

        {allowFreeText && search.trim() && filteredOptions.length === 0 ? (
          <Pressable style={styles.applyTypedBtn} onPress={applyTypedSearch}>
            <Text style={styles.applyTypedText}>Filter by “{search.trim()}”</Text>
          </Pressable>
        ) : null}

        {allowFreeText && search.trim() && filteredOptions.length > 0 ? (
          <Pressable style={styles.applyTypedBtn} onPress={applyTypedSearch}>
            <Text style={styles.applyTypedText}>Apply search “{search.trim()}”</Text>
          </Pressable>
        ) : null}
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
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(3),
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: theme.colors.text,
    paddingVertical: 0
  },
  applyTypedBtn: {
    marginTop: theme.spacing(2),
    paddingVertical: theme.spacing(3),
    paddingHorizontal: theme.spacing(3),
    borderRadius: 10,
    backgroundColor: theme.colors.primaryLight
  },
  applyTypedText: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.primaryDark,
    textAlign: "center"
  }
});
