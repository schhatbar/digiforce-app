import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BottomSheetModal, bottomSheetOptionStyles } from "@components/ui/BottomSheetModal";
import { LabelValueRow } from "@components/ui/LabelValueRow";
import { theme } from "@theme/theme";

export interface FormSelectOption {
  value: string;
  label: string;
}

interface FormSelectFieldProps {
  label: string;
  options: FormSelectOption[];
  value: string;
  onChange: (value: string) => void;
  /** When true, show an empty “Select…” row that clears the value. */
  allowEmpty?: boolean;
  emptyLabel?: string;
  placeholder?: string;
  required?: boolean;
  error?: string;
  disabled?: boolean;
  description?: string;
  /** Show the selected value as a label (no picker chrome). */
  readOnly?: boolean;
}

/**
 * Form enum / fixed-option picker (bottom sheet).
 * Use for status and other closed lists — not free-text fields.
 */
export const FormSelectField: React.FC<FormSelectFieldProps> = ({
  label,
  options,
  value,
  onChange,
  allowEmpty = false,
  emptyLabel = "Select…",
  placeholder = "Select…",
  required = false,
  error,
  disabled = false,
  description,
  readOnly = false
}) => {
  const [visible, setVisible] = useState(false);

  const displayLabel = useMemo(() => {
    const trimmed = String(value || "").trim();
    if (!trimmed) return placeholder;
    return options.find(opt => opt.value === trimmed)?.label ?? trimmed;
  }, [options, placeholder, value]);

  if (readOnly) {
    const trimmed = String(value || "").trim();
    const text = trimmed ? options.find(opt => opt.value === trimmed)?.label ?? trimmed : "—";
    return (
      <View style={styles.wrap}>
        <LabelValueRow label={label} value={text} layout="stacked" isLast />
        {description ? <Text style={styles.description}>{description}</Text> : null}
      </View>
    );
  }

  const open = () => {
    if (!disabled) setVisible(true);
  };

  const close = () => setVisible(false);

  const handleSelect = (next: string) => {
    onChange(next);
    close();
  };

  return (
    <>
      <View style={styles.wrap}>
        <Text style={styles.label}>
          {label}
          {required ? <Text style={styles.required}> *</Text> : null}
        </Text>
        {description ? <Text style={styles.description}>{description}</Text> : null}
        <Pressable
          style={[
            styles.trigger,
            error ? styles.triggerError : null,
            disabled && styles.triggerDisabled
          ]}
          onPress={open}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={label}
        >
          <Text
            style={[styles.triggerText, !String(value || "").trim() && styles.placeholder]}
            numberOfLines={1}
          >
            {displayLabel}
          </Text>
          <Ionicons name="chevron-down" size={18} color={theme.colors.textSecondary} />
        </Pressable>
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>

      <BottomSheetModal visible={visible} onClose={close} title={label} scrollable maxHeight="70%">
        {allowEmpty ? (
          <Pressable
            style={[
              bottomSheetOptionStyles.option,
              !String(value || "").trim() && bottomSheetOptionStyles.optionSelected
            ]}
            onPress={() => handleSelect("")}
          >
            <Text
              style={[
                bottomSheetOptionStyles.optionText,
                !String(value || "").trim() && bottomSheetOptionStyles.optionTextSelected
              ]}
            >
              {emptyLabel}
            </Text>
          </Pressable>
        ) : null}
        {options.map(opt => {
          const selected = value === opt.value;
          return (
            <Pressable
              key={opt.value}
              style={[bottomSheetOptionStyles.option, selected && bottomSheetOptionStyles.optionSelected]}
              onPress={() => handleSelect(opt.value)}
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
  required: {
    color: theme.colors.error
  },
  description: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(2),
    lineHeight: 16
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
  triggerError: {
    borderColor: theme.colors.error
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
  placeholder: {
    color: theme.colors.textSecondary,
    fontWeight: "400"
  },
  error: {
    marginTop: theme.spacing(1),
    fontSize: 12,
    color: theme.colors.error
  }
});
