import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { formatProposalInr } from "@api/proposalsApi";
import { theme } from "@theme/theme";

interface ProposalTotalsCardProps {
  subtotal: number;
  tax: number;
  total: number;
  includeGst: boolean;
  compact?: boolean;
}

export const ProposalTotalsCard: React.FC<ProposalTotalsCardProps> = ({
  subtotal,
  tax,
  total,
  includeGst,
  compact = false
}) => (
  <View style={[styles.wrap, compact && styles.wrapCompact]}>
    <View style={styles.row}>
      <Text style={styles.label}>Subtotal</Text>
      <Text style={styles.value}>{formatProposalInr(subtotal)}</Text>
    </View>
    <View style={styles.row}>
      <Text style={styles.label}>GST (18%)</Text>
      <Text style={styles.value}>
        {includeGst ? formatProposalInr(tax) : "Excluded"}
      </Text>
    </View>
    <View style={[styles.row, styles.totalRow]}>
      <Text style={styles.totalLabel}>Total</Text>
      <Text style={styles.totalValue}>{formatProposalInr(total)}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background,
    padding: theme.spacing(3),
    gap: theme.spacing(1.5)
  },
  wrapCompact: {
    padding: theme.spacing(2)
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: theme.spacing(2)
  },
  label: {
    fontSize: 13,
    color: theme.colors.textSecondary
  },
  value: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.text
  },
  totalRow: {
    marginTop: theme.spacing(1),
    paddingTop: theme.spacing(2),
    borderTopWidth: 1,
    borderTopColor: theme.colors.border
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: "800",
    color: theme.colors.text
  },
  totalValue: {
    fontSize: 18,
    fontWeight: "800",
    color: theme.colors.primaryDark
  }
});
