import React, { useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View
} from "react-native";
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
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={close}
      >
        <Pressable style={styles.overlay} onPress={close}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Select stage</Text>
            {STAGES.map((stage) => (
              <Pressable
                key={stage}
                style={[
                  styles.option,
                  stage === value && styles.optionSelected
                ]}
                onPress={() => handleSelect(stage)}
              >
                <Text
                  style={[
                    styles.optionText,
                    stage === value && styles.optionTextSelected
                  ]}
                >
                  {stage}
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
