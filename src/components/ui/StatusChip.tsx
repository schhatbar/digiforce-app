import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { ApplicationStage } from "@types/domain";
import { displayText } from "@utils/displayValue";
import { theme } from "@theme/theme";

const STATUS_COLORS: Record<string, string> = {
  pending: "#F59E0B",
  approved: "#059669",
  rejected: "#DC2626",
  done: "#059669",
  completed: "#059669",
  open: "#2563EB",
  closed: "#6B7280",
  "in progress": "#F59E0B",
  in_progress: "#F59E0B",
  blocked: "#DC2626",
  new: "#2563EB",
  screening: "#7C3AED",
  interview: "#0D9488",
  offer: "#F59E0B",
  hired: "#059669",
  // quotations and sales orders (server labels)
  draft: "#64748B",
  sent: "#2563EB",
  accepted: "#059669",
  "turned down": "#DC2626",
  expired: "#D97706",
  cancelled: "#6B7280",
  confirmed: "#2563EB",
  "partly dispatched": "#D97706",
  dispatched: "#059669"
};

const APPLICATION_STAGE_COLORS: Record<ApplicationStage, string> = {
  New: "#2563EB",
  Screening: "#7C3AED",
  Interview: "#0D9488",
  Offer: "#F59E0B",
  Hired: "#059669",
  Rejected: "#DC2626"
};

function chipColor(text: string, stage?: ApplicationStage): string {
  if (stage != null) {
    return APPLICATION_STAGE_COLORS[stage] ?? theme.colors.primaryDark;
  }
  const key = text.trim().toLowerCase();
  return STATUS_COLORS[key] ?? theme.colors.primaryDark;
}

interface StatusChipProps {
  stage?: ApplicationStage;
  status?: unknown;
  label?: string;
}

export const StatusChip: React.FC<StatusChipProps> = ({ stage, status, label }) => {
  const text = label ?? (stage != null ? stage : displayText(status, ""));
  if (text === "" || text === "—") return null;
  const backgroundColor = chipColor(text, stage);
  return (
    <View style={[styles.chip, { backgroundColor }]}>
      <Text style={styles.text}>{text}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  chip: {
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  text: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "capitalize"
  }
});
