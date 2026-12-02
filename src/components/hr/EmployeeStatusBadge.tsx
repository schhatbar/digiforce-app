import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { employmentStatusLabel } from "@utils/designationHierarchy";
import { theme } from "@theme/theme";

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  Active: { bg: "#DCFCE7", text: "#166534" },
  Probation: { bg: "#FEF3C7", text: "#92400E" },
  "On Leave": { bg: "#DBEAFE", text: "#1E40AF" },
  Inactive: { bg: "#F1F5F9", text: "#334155" },
  Suspended: { bg: "#FFEDD5", text: "#9A3412" },
  Former: { bg: "#F3F4F6", text: "#4B5563" }
};

interface EmployeeStatusBadgeProps {
  status?: string;
}

export const EmployeeStatusBadge: React.FC<EmployeeStatusBadgeProps> = ({ status }) => {
  const label = employmentStatusLabel(status);
  const colors = STATUS_COLORS[label] ?? STATUS_COLORS.Active;
  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }]}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing(2),
    paddingVertical: 2
  },
  label: {
    fontSize: 12,
    fontWeight: "600"
  }
});
