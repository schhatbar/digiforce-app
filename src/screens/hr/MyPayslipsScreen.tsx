import React from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { AppCard } from "@components/ui/AppCard";
import { ErrorState } from "@components/ui/ErrorState";
import { LoadingOverlay } from "@components/ui/LoadingOverlay";
import { fetchMyPayslips } from "@api/payrollApi";
import { usePermissions } from "@hooks/usePermissions";
import { getApiBaseUrl } from "@config/env";

const MONTHS = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const MyPayslipsScreen: React.FC = () => {
  const { can } = usePermissions();
  const allowed = can("payroll.payslips.view.mine");

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["myPayslips"],
    queryFn: fetchMyPayslips,
    enabled: allowed
  });

  if (!allowed) {
    return (
      <ScreenLayout>
        <Text style={styles.denied}>You do not have permission to view payslips.</Text>
      </ScreenLayout>
    );
  }

  if (isLoading) return <LoadingOverlay visible message="Loading payslips…" />;

  if (isError) {
    return (
      <ScreenLayout>
        <ErrorState message="Could not load payslips." onRetry={() => refetch()} />
      </ScreenLayout>
    );
  }

  const payslips = data?.payslips ?? [];
  const employee = data?.employee;
  const base = getApiBaseUrl().replace(/\/api\/?$/, "");

  return (
    <ScreenLayout>
      <View style={styles.header}>
        <Text style={styles.title}>My Payslips</Text>
        {employee ? (
          <Text style={styles.sub}>
            {employee.fullName} · {employee.employeeCode}
          </Text>
        ) : (
          <Text style={styles.sub}>No employee profile linked to your account.</Text>
        )}
      </View>
      {payslips.length === 0 ? (
        <AppCard>
          <Text style={styles.empty}>No finalized payslips yet.</Text>
        </AppCard>
      ) : (
        payslips.map((p) => {
          const period = p.payrollRun ? `${MONTHS[p.payrollRun.month]} ${p.payrollRun.year}` : "—";
          return (
            <AppCard key={p._id} style={styles.card}>
              <Text style={styles.period}>{period}</Text>
              <Text style={styles.net}>Net ₹{Number(p.netPay || 0).toLocaleString("en-IN")}</Text>
              {p.pdfUrl ? (
                <Text style={styles.link} onPress={() => Linking.openURL(`${base}${p.pdfUrl}`)}>
                  Download PDF
                </Text>
              ) : null}
            </AppCard>
          );
        })
      )}
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  header: { marginBottom: 16 },
  title: { fontSize: 22, fontWeight: "700", color: "#111" },
  sub: { fontSize: 14, color: "#666", marginTop: 4 },
  denied: { padding: 16, color: "#666" },
  empty: { color: "#666" },
  card: { marginBottom: 12 },
  period: { fontSize: 16, fontWeight: "600" },
  net: { fontSize: 14, color: "#333", marginTop: 4 },
  link: { marginTop: 8, color: "#4f46e5", fontWeight: "600" }
});
