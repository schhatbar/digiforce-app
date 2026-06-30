import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BottomSheetModal, bottomSheetOptionStyles } from "@components/ui/BottomSheetModal";
import { theme } from "@theme/theme";
import type { ApplicationStage } from "@types/domain";

const STAGES: ApplicationStage[] = [
  "New",
  "Screening",
  "Interview",
  "Offer",
  "Hired",
  "Rejected"
];

interface ApplicationStatusPickerProps {
  value: ApplicationStage;
  onSelect: (stage: ApplicationStage) => void;
  label?: string;
}

export const ApplicationStatusPicker: React.FC<ApplicationStatusPickerProps> = ({
  value,
  onSelect,
  label = "Stage"
}) => {
  const [visible, setVisible] = useState(false);

  const open = () => setVisible(true);
  const close = () => setVisible(false);

  const handleSelect = (stage: ApplicationStage) => {
    onSelect(stage);
    close();
  };

  return (
    <>
      <View style={styles.trigger}>
        <Text style={styles.label}>{label}</Text>
        <Pressable style={styles.button} onPress={open}>
          <Text style={styles.buttonText}>{value}</Text>
        </Pressable>
      </View>
      <BottomSheetModal visible={visible} onClose={close} title="Select stage">
        {STAGES.map(stage => (
          <Pressable
            key={stage}
            style={[bottomSheetOptionStyles.option, stage === value && bottomSheetOptionStyles.optionSelected]}
            onPress={() => handleSelect(stage)}
          >
            <Text
              style={[
                bottomSheetOptionStyles.optionText,
                stage === value && bottomSheetOptionStyles.optionTextSelected
              ]}
            >
              {stage}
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
  buttonText: {
    fontSize: 16,
    color: theme.colors.text,
    fontWeight: "500"
  }
});
