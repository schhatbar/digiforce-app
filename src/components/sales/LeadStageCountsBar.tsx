import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { STAGE_LABELS, SPANCO_STAGES } from "@config/salesSpanco";
import { getStageColor } from "@theme/stageColors";
import { theme } from "@theme/theme";
import type { SpancoStage } from "@types/domain";

export type LeadStageCounts = Partial<Record<SpancoStage, number>>;

interface LeadStageCountsBarProps {
  counts: LeadStageCounts;
  selectedStage?: SpancoStage | null;
  onStagePress?: (stage: SpancoStage | null) => void;
}

export const LeadStageCountsBar: React.FC<LeadStageCountsBarProps> = ({
  counts,
  selectedStage = null,
  onStagePress
}) => {
  const total = SPANCO_STAGES.reduce((sum, stage) => sum + (counts[stage] ?? 0), 0);

  return (
    <View style={styles.wrap}>
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>Pipeline</Text>
        <Text style={styles.summaryTotal}>
          {total} lead{total === 1 ? "" : "s"}
        </Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {onStagePress ? (
          <Pressable
            onPress={() => onStagePress(null)}
            style={({ pressed }) => [
              styles.chip,
              styles.allChip,
              selectedStage == null && styles.chipSelected,
              pressed && styles.chipPressed
            ]}
          >
            <Text
              style={[
                styles.chipLabel,
                selectedStage == null && styles.chipLabelSelected
              ]}
            >
              All
            </Text>
            <Text
              style={[
                styles.chipValue,
                selectedStage == null && styles.chipValueSelected
              ]}
            >
              {total}
            </Text>
          </Pressable>
        ) : null}
        {SPANCO_STAGES.map(stage => {
          const count = counts[stage] ?? 0;
          const colors = getStageColor(stage);
          const isSelected = selectedStage === stage;
          const shortLabel = STAGE_LABELS[stage].split("-")[0];

          return (
            <Pressable
              key={stage}
              disabled={!onStagePress}
              onPress={() => onStagePress?.(isSelected ? null : stage)}
              style={({ pressed }) => [
                styles.chip,
                {
                  backgroundColor: isSelected ? colors.bg : theme.colors.background,
                  borderColor: isSelected ? colors.accent : theme.colors.border,
                  borderWidth: isSelected ? 2.5 : 1
                },
                isSelected ? styles.chipSelectedStrong : null,
                pressed && onStagePress ? styles.chipPressed : null
              ]}
            >
              <View style={[styles.chipDot, { backgroundColor: colors.accent }]} />
              <Text
                style={[
                  styles.chipLabel,
                  isSelected ? { color: colors.text } : null
                ]}
                numberOfLines={1}
              >
                {shortLabel}
              </Text>
              <Text
                style={[
                  styles.chipValue,
                  isSelected ? { color: colors.text } : null
                ]}
              >
                {count}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    marginTop: theme.spacing(3)
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: theme.spacing(2)
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.4
  },
  summaryTotal: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary
  },
  scrollContent: {
    gap: theme.spacing(1.5),
    paddingRight: theme.spacing(1)
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(1),
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: theme.spacing(1.5),
    paddingHorizontal: theme.spacing(2),
    minWidth: 72
  },
  allChip: {
    backgroundColor: theme.colors.background,
    borderColor: theme.colors.border
  },
  chipSelected: {
    backgroundColor: theme.colors.primaryLight,
    borderColor: theme.colors.primary
  },
  chipSelectedStrong: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3
  },
  chipPressed: {
    opacity: 0.88
  },
  chipDot: {
    width: 6,
    height: 6,
    borderRadius: 3
  },
  chipLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: theme.colors.textSecondary,
    flexShrink: 1
  },
  chipLabelSelected: {
    color: theme.colors.primaryDark
  },
  chipValue: {
    fontSize: 14,
    fontWeight: "800",
    color: theme.colors.text,
    marginLeft: "auto"
  },
  chipValueSelected: {
    color: theme.colors.primaryDark
  }
});
