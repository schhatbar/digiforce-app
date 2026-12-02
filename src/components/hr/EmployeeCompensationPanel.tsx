import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { listEmployeeCompensations, type SalaryLine } from "@api/compensationApi";
import { AppCard } from "@components/ui/AppCard";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { formatDateDisplay } from "@utils/dateFormat";
import { formatInr } from "@utils/money";
import { theme } from "@theme/theme";

interface EmployeeCompensationPanelProps {
  employeeId: string;
}

function netMonthly(lines: SalaryLine[]): number | null {
  if (lines.length === 0) return null;
  const gross = lines
    .filter(line => line.category === "earning")
    .reduce((sum, line) => sum + line.monthlyAmount, 0);
  const deductions = lines
    .filter(line => line.category === "deduction")
    .reduce((sum, line) => sum + line.monthlyAmount, 0);
  return Math.round((gross - deductions) * 100) / 100;
}

function Breakdown({ title, lines, color }: { title: string; lines: SalaryLine[]; color: string }) {
  if (lines.length === 0) return null;
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color }]}>{title}</Text>
      {lines.map(line => (
        <View key={`${line.code}-${line.name}`} style={styles.line}>
          <Text style={styles.lineName}>{line.name}</Text>
          <Text style={styles.lineAmount}>{formatInr(line.monthlyAmount)}</Text>
          <Text style={styles.lineAnnual}>{formatInr(line.annualAmount)} / yr</Text>
        </View>
      ))}
    </View>
  );
}

export const EmployeeCompensationPanel: React.FC<EmployeeCompensationPanelProps> = ({ employeeId }) => {
  const { data = [], isLoading, isError } = useQuery({
    queryKey: ["employee-compensation", employeeId],
    queryFn: () => listEmployeeCompensations(employeeId)
  });

  const active = data.find(row => row.status === "active");
  const history = data.filter(row => row.status !== "active");
  const net = useMemo(() => (active ? netMonthly(active.snapshot) : null), [active]);

  if (isLoading) return <LoadingSpinner />;
  if (isError) {
    return (
      <AppCard>
        <Text style={styles.emptyTitle}>Could not load compensation</Text>
        <Text style={styles.emptyBody}>Salary details stay on the employee profile when the payroll API is available.</Text>
      </AppCard>
    );
  }
  if (!active) {
    return (
      <AppCard>
        <Text style={styles.emptyTitle}>No compensation assigned</Text>
        <Text style={styles.emptyBody}>
          Annual CTC and the salary structure are set on the web employee profile. Payroll uses that record for payslips.
        </Text>
      </AppCard>
    );
  }

  const monthly = Math.round((active.ctcAnnual / 12) * 100) / 100;
  const effective = formatDateDisplay(active.effectiveFrom);
  const earnings = active.snapshot.filter(line => line.category === "earning");
  const deductions = active.snapshot.filter(line => line.category === "deduction");
  const employer = active.snapshot.filter(line => line.category === "employer_contribution");

  return (
    <View style={styles.stack}>
      <View style={styles.stats}>
        <AppCard style={styles.stat}>
          <Text style={styles.statLabel}>Annual CTC</Text>
          <Text style={styles.statValue}>
            {active.ctcAnnual === 0 ? "₹0 unpaid" : formatInr(active.ctcAnnual)}
          </Text>
          <Text style={styles.statSub}>
            {active.ctcAnnual === 0 ? "No stipend" : `${formatInr(monthly)} per month`}
          </Text>
        </AppCard>
        <AppCard style={styles.stat}>
          <Text style={styles.statLabel}>Effective from</Text>
          <Text style={styles.statValue}>{effective || "—"}</Text>
          <Text style={styles.statSub}>{active.revisionReason || "Current salary"}</Text>
        </AppCard>
        <AppCard style={styles.stat}>
          <Text style={styles.statLabel}>Salary structure</Text>
          <Text style={styles.statValue}>{active.structureName || "Default structure"}</Text>
          <Text style={styles.statSub}>Component split template</Text>
        </AppCard>
        <AppCard style={styles.stat}>
          <Text style={styles.statLabel}>Est. net monthly</Text>
          <Text style={styles.statValue}>{net != null ? formatInr(net) : "—"}</Text>
          <Text style={styles.statSub}>From active bifurcation</Text>
        </AppCard>
      </View>

      <AppCard>
        <Text style={styles.cardTitle}>Current salary breakdown</Text>
        <Text style={styles.cardHint}>Snapshot saved when compensation was assigned</Text>
        <Breakdown title="Earnings" lines={earnings} color="#047857" />
        <Breakdown title="Deductions" lines={deductions} color="#BE123C" />
        <Breakdown title="Employer contributions" lines={employer} color="#6D28D9" />
        {active.snapshot.length === 0 ? (
          <Text style={styles.emptyBody}>No bifurcation data.</Text>
        ) : null}
      </AppCard>

      {history.length > 0 ? (
        <AppCard>
          <Text style={styles.cardTitle}>Earlier revisions</Text>
          {history.map(row => (
            <View key={row.id} style={styles.historyRow}>
              <Text style={styles.historyStatus}>{row.status}</Text>
              <Text style={styles.historyValue}>{formatInr(row.ctcAnnual)}</Text>
              <Text style={styles.historyDate}>{formatDateDisplay(row.effectiveFrom) || "—"}</Text>
            </View>
          ))}
        </AppCard>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  stack: { gap: theme.spacing(3) },
  stats: { gap: theme.spacing(2) },
  stat: { gap: 2 },
  statLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.4,
    textTransform: "uppercase",
    color: theme.colors.textSecondary
  },
  statValue: { fontSize: 18, fontWeight: "800", color: theme.colors.text },
  statSub: { fontSize: 12, color: theme.colors.textSecondary },
  cardTitle: { fontSize: 15, fontWeight: "700", color: theme.colors.text },
  cardHint: { marginTop: 2, marginBottom: theme.spacing(2), fontSize: 12, color: theme.colors.textSecondary },
  section: { marginTop: theme.spacing(2) },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.4,
    textTransform: "uppercase",
    marginBottom: theme.spacing(1)
  },
  line: {
    paddingVertical: theme.spacing(1.5),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border
  },
  lineName: { fontSize: 14, fontWeight: "600", color: theme.colors.text },
  lineAmount: { marginTop: 2, fontSize: 13, color: theme.colors.text },
  lineAnnual: { fontSize: 12, color: theme.colors.textSecondary },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: theme.colors.text },
  emptyBody: { marginTop: theme.spacing(1), fontSize: 13, lineHeight: 18, color: theme.colors.textSecondary },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(2),
    paddingVertical: theme.spacing(2),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border
  },
  historyStatus: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.text,
    textTransform: "capitalize"
  },
  historyValue: { fontSize: 13, fontWeight: "700", color: theme.colors.text },
  historyDate: { fontSize: 12, color: theme.colors.textSecondary }
});
