import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BottomSheetModal, bottomSheetOptionStyles } from "@components/ui/BottomSheetModal";
import { LEAD_TYPES } from "@config/salesLeadTypes";
import { theme } from "@theme/theme";
import type { LeadType } from "@types/domain";

interface LeadTypePickerProps {
  value: LeadType;
  onSelect: (type: LeadType) => void;
  label?: string;
  disabled?: boolean;
  /** Removes outer margin when used inside FormFieldStack. */
  embedded?: boolean;
}

export const LeadTypePicker: React.FC<LeadTypePickerProps> = ({
  value,
  onSelect,
  label = "Lead type",
  disabled = false,
  embedded = false
}) => {
  const [visible, setVisible] = useState(false);

  const open = () => {
    if (!disabled) setVisible(true);
  };
  const close = () => setVisible(false);

  const handleSelect = (type: LeadType) => {
    onSelect(type);
    close();
  };

  const selectedLabel = LEAD_TYPES.find(t => t.code === value)?.label ?? value;

  return (
    <>
      <View style={[styles.trigger, embedded && styles.triggerEmbedded]}>
        <Text style={styles.label}>{label}</Text>
        <Pressable
          style={[styles.button, disabled && styles.buttonDisabled]}
          onPress={open}
          disabled={disabled}
        >
          <Text style={styles.buttonText}>{selectedLabel}</Text>
        </Pressable>
      </View>
      <BottomSheetModal visible={visible} onClose={close} title="Select lead type">
        {LEAD_TYPES.map(type => (
          <Pressable
            key={type.code}
            style={[
              bottomSheetOptionStyles.option,
              type.code === value && bottomSheetOptionStyles.optionSelected
            ]}
            onPress={() => handleSelect(type.code)}
          >
            <Text
              style={[
                bottomSheetOptionStyles.optionText,
                type.code === value && bottomSheetOptionStyles.optionTextSelected
              ]}
            >
              {type.label}
            </Text>
          </Pressable>
        ))}
      </BottomSheetModal>
    </>
  );
};

const styles = StyleSheet.create({
  trigger: {
    marginBottom: theme.spacing(2)
  },
  triggerEmbedded: {
    marginBottom: 0
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: theme.colors.text,
    marginBottom: theme.spacing(2)
  },
  button: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 8,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(3),
    backgroundColor: theme.colors.surface
  },
  buttonDisabled: {
    opacity: 0.6
  },
  buttonText: {
    fontSize: 16,
    color: theme.colors.text,
    fontWeight: "500"
  }
});
