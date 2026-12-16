import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { AppCard } from "@components/ui/AppCard";
import type { SalesDocLine } from "@api/quotationsApi";
import { formatMoney, formatQty } from "@utils/salesDocFormat";
import { theme } from "@theme/theme";

/** A titled card section used on product, quotation and order pages. */
export const DocSection: React.FC<{ title: string; hint?: string; children: React.ReactNode }> = ({
  title,
  hint,
  children
}) => (
  <AppCard style={styles.section}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    <View style={styles.sectionBody}>{children}</View>
  </AppCard>
);

/** Label on the left, value on the right. */
export const DocRow: React.FC<{ label: string; value?: string | null; strong?: boolean }> = ({
  label,
  value,
  strong
}) => {
  if (value == null || value === "") return null;
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, strong && styles.rowStrong]} selectable>
        {value}
      </Text>
    </View>
  );
};

/** One item line: name, quantity × rate, discount, GST and line total; extra is amber unless it is good news. */
export const DocLineRow: React.FC<{ line: SalesDocLine; extra?: string | null; extraOk?: boolean }> = ({
  line,
  extra,
  extraOk
}) => (
  <View style={styles.line}>
    <View style={styles.lineTop}>
      <Text style={styles.lineName}>{line.name}</Text>
      <Text style={styles.lineTotal}>{formatMoney(line.total)}</Text>
    </View>
    <Text style={styles.lineMeta}>
      {formatQty(line.qty, line.unit)} × {formatMoney(line.unitPrice)}
      {line.priceIncludesTax ? " incl. GST" : ""}
      {line.discountPercent ? ` · ${line.discountPercent}% off` : ""} · GST {line.gstRate}%
    </Text>
    {extra ? <Text style={[styles.lineExtra, extraOk && styles.lineExtraOk]}>{extra}</Text> : null}
  </View>
);

/** Totals block shared by quotations and orders. */
export const DocTotals: React.FC<{
  subtotal: number;
  discountTotal?: number;
  taxTotal: number;
  roundOff?: number;
  total: number;
  taxType?: "intra" | "inter";
}> = ({ subtotal, discountTotal, taxTotal, roundOff, total, taxType }) => (
  <View>
    <DocRow label="Before tax" value={formatMoney(subtotal)} />
    {discountTotal ? <DocRow label="Discount given" value={`− ${formatMoney(discountTotal)}`} /> : null}
    <DocRow
      label={taxType === "inter" ? "IGST" : taxType === "intra" ? "CGST + SGST" : "GST"}
      value={formatMoney(taxTotal)}
    />
    {roundOff ? <DocRow label="Round off" value={formatMoney(roundOff)} /> : null}
    <DocRow label="Total" value={formatMoney(total)} strong />
  </View>
);

const styles = StyleSheet.create({
  section: {
    marginBottom: theme.spacing(2)
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.text
  },
  hint: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2
  },
  sectionBody: {
    marginTop: theme.spacing(1.5),
    gap: theme.spacing(1)
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: theme.spacing(2),
    paddingVertical: 2
  },
  rowLabel: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    flexShrink: 0
  },
  rowValue: {
    fontSize: 13,
    color: theme.colors.text,
    flex: 1,
    textAlign: "right"
  },
  rowStrong: {
    fontSize: 15,
    fontWeight: "700"
  },
  line: {
    paddingVertical: theme.spacing(1),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border
  },
  lineTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: theme.spacing(2)
  },
  lineName: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.text
  },
  lineTotal: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.text
  },
  lineMeta: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2
  },
  lineExtra: {
    fontSize: 12,
    color: "#B45309",
    marginTop: 2
  },
  lineExtraOk: {
    color: "#047857"
  }
});
