import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { formatLeadType, resolveLeadType } from "@config/salesLeadTypes";
import { getLeadTypeColor } from "@theme/leadTypeColors";
import type { LeadType } from "@types/domain";

interface LeadTypeBadgeProps {
  type?: LeadType | string | null;
  compact?: boolean;
}

export const LeadTypeBadge: React.FC<LeadTypeBadgeProps> = ({ type, compact = false }) => {
  const code = resolveLeadType(type);
  const label = formatLeadType(code);
  if (!label || label === "—") return null;

  const colors = getLeadTypeColor(code);

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: colors.bg, borderColor: colors.border },
        compact && styles.compact
      ]}
    >
      <Text style={[styles.text, { color: colors.text }, compact && styles.textCompact]}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    borderRadius: 999,
    borderWidth: 1,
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
