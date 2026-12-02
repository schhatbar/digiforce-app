import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { ClientStatus } from "@constants/clientStatus";
import { theme } from "@theme/theme";

const STATUS_STYLE: Record<
  string,
  { bg: string; text: string; border: string }
> = {
  Draft: { bg: "#F1F5F9", text: "#475569", border: "#CBD5E1" },
  Active: { bg: "#ECFDF5", text: "#047857", border: "#A7F3D0" },
  Inactive: { bg: "#F8FAFC", text: "#64748B", border: "#E2E8F0" },
  "On Hold": { bg: "#FFFBEB", text: "#B45309", border: "#FDE68A" }
};

export function ClientStatusBadge({ status }: { status?: string | null }) {
  const key = String(status || "").trim() || "Active";
  const style = STATUS_STYLE[key] ?? STATUS_STYLE.Inactive;
  return (
    <View style={[styles.badge, { backgroundColor: style.bg, borderColor: style.border }]}>
      <Text style={[styles.text, { color: style.text }]}>{key as ClientStatus | string}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4
  },
  text: {
    fontSize: 11,
    fontWeight: "700"
  }
});
