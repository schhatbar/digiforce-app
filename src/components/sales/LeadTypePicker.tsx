import React, { useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View
} from "react-native";
import { LEAD_TYPES } from "@config/salesLeadTypes";
import { theme } from "@theme/theme";
import type { LeadType } from "@types/domain";

interface LeadTypePickerProps {
  value: LeadType;
  onSelect: (type: LeadType) => void;
  label?: string;
  disabled?: boolean;
}

export const LeadTypePicker: React.FC<LeadTypePickerProps> = ({
  value,
  onSelect,
  label = "Lead type",
  disabled = false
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
      <View style={styles.trigger}>
        <Text style={styles.label}>{label}</Text>
        <Pressable
          style={[styles.button, disabled && styles.buttonDisabled]}
          onPress={open}
          disabled={disabled}
        >
          <Text style={styles.buttonText}>{selectedLabel}</Text>
        </Pressable>
      </View>
      <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
        <Pressable style={styles.overlay} onPress={close}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Select lead type</Text>
            {LEAD_TYPES.map(type => (
              <Pressable
                key={type.code}
                style={[styles.option, type.code === value && styles.optionSelected]}
                onPress={() => handleSelect(type.code)}
              >
                <Text
                  style={[
                    styles.optionText,
                    type.code === value && styles.optionTextSelected
                  ]}
                >
                  {type.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  trigger: {
    marginBottom: theme.spacing(2)
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(1)
  },
  button: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 8,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    backgroundColor: theme.colors.surface
  },
  buttonDisabled: {
    opacity: 0.6
  },
  buttonText: {
    fontSize: 16,
    color: theme.colors.text,
    fontWeight: "500"
  },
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
  sheetTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: theme.colors.text,
    marginBottom: theme.spacing(3)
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
