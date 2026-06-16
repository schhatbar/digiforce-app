import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { STAGE_LABELS } from "@config/salesSpanco";
import { getStageColor } from "@theme/stageColors";
import type { SpancoStage } from "@types/domain";

interface StageBadgeProps {
  stage: SpancoStage;
  compact?: boolean;
}

export const StageBadge: React.FC<StageBadgeProps> = ({ stage, compact = false }) => {
  const colors = getStageColor(stage);
  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }, compact && styles.compact]}>
      <Text style={[styles.text, { color: colors.text }, compact && styles.textCompact]}>
        {STAGE_LABELS[stage]}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  compact: {
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  text: {
    fontSize: 12,
    fontWeight: "700"
  },
  textCompact: {
    fontSize: 10
  }
});
