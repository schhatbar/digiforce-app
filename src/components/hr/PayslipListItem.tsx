import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppCard } from "@components/ui/AppCard";
import { useAppTheme } from "@hooks/useAppTheme";
import { formatPayslipMoney } from "@utils/payslipSections";
import type { PayslipRow } from "@api/payrollApi";

const MONTHS = [
  "",
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];

export function payslipPeriodLabel(row: PayslipRow): string {
  const month = Number(row.payrollRun?.month) || 0;
  const year = Number(row.payrollRun?.year) || 0;
  if (month >= 1 && month <= 12 && year) return `${MONTHS[month]} ${year}`;
  return "Payslip";
}

function MetaRow({
  icon,
  label
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
}) {
  const { theme } = useAppTheme();
  return (
    <View style={styles.metaRow}>
      <Ionicons name={icon} size={14} color={theme.colors.textSecondary} />
      <Text style={[styles.metaText, { color: theme.colors.textSecondary }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

type Props = {
  payslip: PayslipRow;
  downloading?: boolean;
  onDownload: () => void;
};

export function PayslipListItem({ payslip, downloading, onDownload }: Props) {
  const { theme } = useAppTheme();
  const period = payslipPeriodLabel(payslip);
  const gross = payslip.grossEarnings != null ? formatPayslipMoney(payslip.grossEarnings) : null;
  const deductions = payslip.totalDeductions != null ? formatPayslipMoney(payslip.totalDeductions) : null;
  const paid =
    payslip.paidDays != null
      ? `${payslip.paidDays} paid day${payslip.paidDays === 1 ? "" : "s"}`
      : null;
  const working =
    payslip.totalWorkingDays != null ? `${payslip.totalWorkingDays} working` : null;
  const lop = payslip.lopDays != null && payslip.lopDays > 0 ? `${payslip.lopDays} LOP` : null;
  const daysHint = [paid, working, lop].filter(Boolean).join(" · ");

  return (
    <AppCard style={styles.card}>
      <View style={[styles.accent, { backgroundColor: theme.colors.success }]} />
      <View style={styles.topRow}>
        <View
          style={[
            styles.avatar,
            {
              backgroundColor: theme.colors.primaryLight,
              borderColor: `${theme.colors.primary}33`
            }
          ]}
        >
          <Ionicons name="wallet-outline" size={20} color={theme.colors.primaryDark} />
        </View>
        <View style={styles.titleCol}>
          <Text style={[styles.period, { color: theme.colors.text }]} numberOfLines={1}>
            {period}
          </Text>
          <Text style={[styles.netLabel, { color: theme.colors.textSecondary }]}>Net pay</Text>
        </View>
        <Text style={[styles.net, { color: theme.colors.text }]}>{formatPayslipMoney(payslip.netPay)}</Text>
      </View>

      <View style={styles.metaBlock}>
        {gross ? <MetaRow icon="trending-up-outline" label={`Gross ${gross}`} /> : null}
        {deductions ? <MetaRow icon="remove-circle-outline" label={`Deductions ${deductions}`} /> : null}
        {daysHint ? <MetaRow icon="calendar-outline" label={daysHint} /> : null}
      </View>

      <Pressable
        onPress={onDownload}
        disabled={downloading}
        style={({ pressed }) => [styles.footer, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={`Download PDF for ${period}`}
      >
        <Text style={[styles.openHint, { color: theme.colors.primary }]}>
          {downloading ? "Opening PDF…" : "Download PDF"}
        </Text>
        <Ionicons
          name={downloading ? "hourglass-outline" : "download-outline"}
          size={16}
          color={theme.colors.primary}
        />
      </Pressable>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: "hidden",
    paddingLeft: 14
  },
  accent: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 4
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  titleCol: {
    flex: 1,
    minWidth: 0
  },
  period: {
    fontSize: 16,
    fontWeight: "700"
  },
  netLabel: {
    marginTop: 2,
    fontSize: 12
  },
  net: {
    fontSize: 16,
    fontWeight: "800"
  },
  metaBlock: {
    marginTop: 10,
    gap: 6
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6
  },
  metaText: {
    flex: 1,
    fontSize: 13
  },
  footer: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(15,23,42,0.08)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  openHint: {
    fontSize: 13,
    fontWeight: "700"
  },
  pressed: {
    opacity: 0.7
  }
});
