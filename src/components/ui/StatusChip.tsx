import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { theme } from "@theme/theme";
import type { ApplicationStage } from "@types/domain";

const STAGE_COLORS: Record<ApplicationStage, string> = {
  New: "#3B82F6",
  Screening: "#8B5CF6",
  Interview: "#F59E0B",
  Offer: "#10B981",
  Hired: "#059669",
  Rejected: "#6B7280"
};

interface StatusChipProps {
  stage: ApplicationStage;
}

export const StatusChip: React.FC<StatusChipProps> = ({ stage }) => {
  const bg = STAGE_COLORS[stage] ?? theme.colors.textSecondary;
  return (
    <View style={[styles.chip, { backgroundColor: bg }]}>
      <Text style={styles.text}>{stage}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: theme.spacing(2),
    paddingVertical: theme.spacing(1),
    borderRadius: 999,
    alignSelf: "flex-start"
  },
  text: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600"
  }
});
