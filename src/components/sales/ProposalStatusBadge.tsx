import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { ProposalStatus } from "@api/proposalsApi";

const STATUS_STYLES: Record<
  ProposalStatus,
  { backgroundColor: string; color: string }
> = {
  Draft: { backgroundColor: "#f1f5f9", color: "#334155" },
  Sent: { backgroundColor: "#dbeafe", color: "#1d4ed8" },
  Viewed: { backgroundColor: "#e0e7ff", color: "#4338ca" },
  Accepted: { backgroundColor: "#d1fae5", color: "#047857" },
  Rejected: { backgroundColor: "#fee2e2", color: "#b91c1c" }
};

interface ProposalStatusBadgeProps {
  status: ProposalStatus;
}

export const ProposalStatusBadge: React.FC<ProposalStatusBadgeProps> = ({ status }) => {
  const palette = STATUS_STYLES[status] ?? STATUS_STYLES.Draft;
  return (
    <View style={[styles.badge, { backgroundColor: palette.backgroundColor }]}>
      <Text style={[styles.text, { color: palette.color }]}>{status}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  text: {
    fontSize: 12,
    fontWeight: "700"
  }
});
