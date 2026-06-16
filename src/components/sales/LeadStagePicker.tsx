import React, { useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View
} from "react-native";
import { STAGE_LABELS, SPANCO_STAGES } from "@config/salesSpanco";
import { theme } from "@theme/theme";
import type { SpancoStage } from "@types/domain";

interface LeadStagePickerProps {
  value: SpancoStage;
  onSelect: (stage: SpancoStage) => void;
  label?: string;
  disabled?: boolean;
}

export const LeadStagePicker: React.FC<LeadStagePickerProps> = ({
  value,
  onSelect,
  label = "SPANCO stage",
  disabled = false
}) => {
  const [visible, setVisible] = useState(false);

  const open = () => {
    if (!disabled) setVisible(true);
  };
  const close = () => setVisible(false);

  const handleSelect = (stage: SpancoStage) => {
    onSelect(stage);
    close();
  };

  return (
    <>
      <View style={styles.trigger}>
        <Text style={styles.label}>{label}</Text>
        <Pressable
          style={[styles.button, disabled && styles.buttonDisabled]}
          onPress={open}
          disabled={disabled}
        >
          <Text style={styles.buttonText}>{STAGE_LABELS[value] ?? value}</Text>
        </Pressable>
      </View>
      <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
        <Pressable style={styles.overlay} onPress={close}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Move lead to stage</Text>
            {SPANCO_STAGES.map(stage => (
              <Pressable
                key={stage}
                style={[styles.option, stage === value && styles.optionSelected]}
                onPress={() => handleSelect(stage)}
              >
                <Text
                  style={[
                    styles.optionText,
                    stage === value && styles.optionTextSelected
                  ]}
                >
                  {STAGE_LABELS[stage]}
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
