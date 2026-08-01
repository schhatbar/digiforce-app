import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BottomSheetModal, bottomSheetOptionStyles } from "@components/ui/BottomSheetModal";
import { STAGE_LABELS } from "@config/salesSpanco";
import { theme } from "@theme/theme";
import type { SpancoStage } from "@types/domain";
import { getAllowedTargetStages } from "@utils/salesPipelineStage";

interface LeadStagePickerProps {
  value: SpancoStage;
  onSelect: (stage: SpancoStage) => void;
  label?: string;
  disabled?: boolean;
  embedded?: boolean;
  /** When set, only these stages appear (e.g. no backward moves from Closure). */
  allowedStages?: SpancoStage[];
}

export const LeadStagePicker: React.FC<LeadStagePickerProps> = ({
  value,
  onSelect,
  label = "SPANCO stage",
  disabled = false,
  embedded = false,
  allowedStages
}) => {
  const [visible, setVisible] = useState(false);
  const stageOptions = allowedStages ?? getAllowedTargetStages(value);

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
      <View style={[styles.trigger, embedded && styles.triggerEmbedded]}>
        <Text style={styles.label}>{label}</Text>
        <Pressable
          style={[styles.button, disabled && styles.buttonDisabled]}
          onPress={open}
          disabled={disabled}
        >
          <Text style={styles.buttonText}>{STAGE_LABELS[value] ?? value}</Text>
        </Pressable>
      </View>
      <BottomSheetModal visible={visible} onClose={close} title="Move lead to stage">
        {stageOptions.map(stage => (
          <Pressable
            key={stage}
            style={[
              bottomSheetOptionStyles.option,
              stage === value && bottomSheetOptionStyles.optionSelected
            ]}
            onPress={() => handleSelect(stage)}
          >
            <Text
              style={[
                bottomSheetOptionStyles.optionText,
                stage === value && bottomSheetOptionStyles.optionTextSelected
              ]}
            >
              {STAGE_LABELS[stage]}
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
