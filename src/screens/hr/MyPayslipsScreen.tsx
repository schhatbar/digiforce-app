import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Linking, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { getApiErrorMessage } from "@api/client";
import { fetchMyPayslipPdfUrl, fetchMyPayslips, type PayslipRow } from "@api/payrollApi";
import { EmptyState } from "@components/ui/EmptyState";
import { ErrorState } from "@components/ui/ErrorState";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { SelectChip } from "@components/ui/SelectChip";
import { PayslipLineList } from "@components/hr/PayslipLineList";
import { PayslipListItem, payslipPeriodLabel } from "@components/hr/PayslipListItem";
import { PayslipSummaryStat } from "@components/hr/PayslipSummaryStat";
import { useAppToast } from "@hooks/useAppToast";
import { useAppTheme } from "@hooks/useAppTheme";
import { usePermissions } from "@hooks/usePermissions";
import { getApiBaseUrl } from "@config/env";
import { formatPayslipMoney, splitPayslipSections } from "@utils/payslipSections";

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

type LineTab = "earnings" | "deductions" | "employer";

function sortPayslips(list: PayslipRow[]) {
  return [...list].sort((a, b) => {
    const ay = Number(a.payrollRun?.year) || 0;
    const by = Number(b.payrollRun?.year) || 0;
    if (ay !== by) return by - ay;
    return (Number(b.payrollRun?.month) || 0) - (Number(a.payrollRun?.month) || 0);
  });
}

function resolvePdfHref(pdfUrl?: string) {
  const raw = String(pdfUrl || "").trim();
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  const base = getApiBaseUrl().replace(/\/api\/?$/, "");
  return `${base}${raw.startsWith("/") ? raw : `/${raw}`}`;
}

export const MyPayslipsScreen: React.FC = () => {
  const toast = useAppToast();
  const { theme } = useAppTheme();
  const { can } = usePermissions();
  const allowed = can("payroll.payslips.view.mine");
  const [year, setYear] = useState("");
  const [month, setMonth] = useState("");
  const [lineTab, setLineTab] = useState<LineTab>("earnings");
  const [opening, setOpening] = useState(false);

  const { data, isLoading, isError, isRefetching, refetch } = useQuery({
    queryKey: ["myPayslips"],
    queryFn: fetchMyPayslips,
    enabled: allowed
  });

  const payslips = useMemo(() => sortPayslips(data?.payslips ?? []), [data?.payslips]);
  const employee = data?.employee ?? null;

  const years = useMemo(() => {
    const set = new Set(payslips.map(p => Number(p.payrollRun?.year)).filter(Boolean));
    return [...set].sort((a, b) => b - a);
  }, [payslips]);

  useEffect(() => {
    if (!payslips.length) return;
    const latest = payslips[0];
    const latestYear = String(Number(latest.payrollRun?.year) || "");
    const latestMonth = String(Number(latest.payrollRun?.month) || "");
    setYear(prev => prev || latestYear);
    setMonth(prev => prev || latestMonth);
  }, [payslips]);

  const monthsInYear = useMemo(() => {
    const y = Number(year);
    const months = payslips
      .filter(p => Number(p.payrollRun?.year) === y)
      .map(p => Number(p.payrollRun?.month))
      .filter(Boolean);
    return [...new Set(months)].sort((a, b) => b - a);
  }, [payslips, year]);

  useEffect(() => {
    if (!year || !monthsInYear.length) return;
    if (!monthsInYear.includes(Number(month))) {
      setMonth(String(monthsInYear[0]));
      setLineTab("earnings");
    }
  }, [year, monthsInYear, month]);

  const selected = useMemo(() => {
    const y = Number(year);
    const m = Number(month);
    return (
      payslips.find(p => Number(p.payrollRun?.year) === y && Number(p.payrollRun?.month) === m) || null
    );
  }, [payslips, year, month]);

  const sections = useMemo(() => splitPayslipSections(selected), [selected]);
  const employerLines = useMemo(
    () =>
      (selected?.employerContributions || []).map(line => ({
        ...line,
        name: line.name || line.code || "Employer contribution",
        displayAmount: Number(line.amount) || 0,
        displayYtd: Number(line.ytdAmount ?? line.amount) || 0
      })),
    [selected]
  );

  const openPdf = useCallback(
    async (row: PayslipRow) => {
      setOpening(true);
      try {
        try {
          const signed = await fetchMyPayslipPdfUrl(row._id);
          await Linking.openURL(signed);
          return;
        } catch (err) {
          const fallback = resolvePdfHref(row.pdfUrl);
          if (fallback) {
            await Linking.openURL(fallback);
            return;
          }
          throw err;
        }
      } catch (err) {
        toast.error(getApiErrorMessage(err, "Could not open payslip PDF."));
      } finally {
        setOpening(false);
      }
    },
    [toast]
  );

  if (!allowed) {
    return (
      <ScreenLayout>
        <ScreenHeader title="My payslips" subtitle="Payroll" icon="wallet-outline" />
        <EmptyState title="No access" message="You do not have permission to view payslips." />
      </ScreenLayout>
    );
  }

  if (isLoading && !data) {
    return (
      <ScreenLayout>
        <ScreenHeader title="My payslips" subtitle="Payroll" icon="wallet-outline" />
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  if (isError && !data) {
    return (
      <ScreenLayout>
        <ScreenHeader title="My payslips" subtitle="Payroll" icon="wallet-outline" />
        <ErrorState message="Could not load payslips." onRetry={() => void refetch()} />
      </ScreenLayout>
    );
  }

  const subtitle = employee
    ? `${employee.fullName} · ${employee.employeeCode}`
    : "No employee profile linked to your account.";

  const deductionLines = [...sections.contributions, ...sections.taxesAndDeductions];
  const paidDays = selected?.paidDays ?? 0;
  const workingDays = selected?.totalWorkingDays ?? 0;
  const lopDays = selected?.lopDays ?? 0;

  return (
    <ScreenLayout>
      <ScreenHeader title="My payslips" subtitle={subtitle} icon="wallet-outline" />
      <ScreenScrollView
        refreshControl={
          <RefreshControl refreshing={isRefetching && !isLoading} onRefresh={() => void refetch()} />
        }
        contentContainerStyle={styles.body}
      >
        {!employee ? (
          <EmptyState
            title="No employee profile"
            message="Ask HR to link your user account to an employee record."
          />
        ) : !payslips.length ? (
          <EmptyState
            title="No payslips yet"
            message="Finalized payslips will appear here after payroll is processed."
          />
        ) : (
          <>
            {years.length ? (
              <View>
                <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>Year</Text>
                <ScrollView
                  horizontal
                  nestedScrollEnabled
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipRow}
                >
                  {years.map(y => (
                    <SelectChip
                      key={y}
                      label={String(y)}
                      selected={String(y) === year}
                      onPress={() => {
                        setYear(String(y));
                        setLineTab("earnings");
                      }}
                    />
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {monthsInYear.length ? (
              <View>
                <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>Month</Text>
                <ScrollView
                  horizontal
                  nestedScrollEnabled
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipRow}
                >
                  {monthsInYear.map(m => (
                    <SelectChip
                      key={m}
                      label={MONTHS[m] || String(m)}
                      selected={String(m) === month}
                      onPress={() => {
                        setMonth(String(m));
                        setLineTab("earnings");
                      }}
                    />
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {!selected ? (
              <EmptyState title="No payslip for this month" message="Pick another month or year." />
            ) : (
              <>
                <PayslipListItem
                  payslip={selected}
                  downloading={opening}
                  onDownload={() => void openPdf(selected)}
                />

                <View style={styles.stats}>
                  <PayslipSummaryStat
                    label="Gross earnings"
                    value={formatPayslipMoney(sections.totals.earnings || selected.grossEarnings)}
                    hint="Total (A)"
                    tone="gross"
                  />
                  <PayslipSummaryStat
                    label="Deductions"
                    value={formatPayslipMoney(
                      sections.totals.contributions + sections.totals.taxes || selected.totalDeductions
                    )}
                    hint="Contributions + taxes"
                    tone="deduct"
                  />
                  <PayslipSummaryStat
                    label="Net pay"
                    value={formatPayslipMoney(sections.totals.netPayable || selected.netPay)}
                    hint={payslipPeriodLabel(selected)}
                    tone="net"
                  />
                  <PayslipSummaryStat
                    label="Paid days"
                    value={paidDays}
                    hint={`${workingDays} working · ${lopDays} LOP`}
                    tone="days"
                  />
                </View>

                <ScrollView
                  horizontal
                  nestedScrollEnabled
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipRow}
                >
                  <SelectChip
                    label="Earnings"
                    badge={sections.earnings.length}
                    selected={lineTab === "earnings"}
                    onPress={() => setLineTab("earnings")}
                  />
                  <SelectChip
                    label="Deductions"
                    badge={deductionLines.length}
                    selected={lineTab === "deductions"}
                    onPress={() => setLineTab("deductions")}
                  />
                  <SelectChip
                    label="Employer"
                    badge={employerLines.length}
                    selected={lineTab === "employer"}
                    onPress={() => setLineTab("employer")}
                  />
                </ScrollView>

                {lineTab === "earnings" ? (
                  <PayslipLineList
                    title="Earnings"
                    lines={sections.earnings}
                    emptyMessage="No earning lines on this payslip."
                  />
                ) : null}
                {lineTab === "deductions" ? (
                  <PayslipLineList
                    title="Deductions"
                    lines={deductionLines}
                    emptyMessage="No deduction lines on this payslip."
                  />
                ) : null}
                {lineTab === "employer" ? (
                  <PayslipLineList
                    title="Employer contributions"
                    lines={employerLines}
                    emptyMessage="No employer contribution lines on this payslip."
                  />
                ) : null}
              </>
            )}
          </>
        )}
      </ScreenScrollView>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  body: {
    padding: 16,
    gap: 14
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginBottom: 8
  },
  chipRow: {
    gap: 8,
    paddingRight: 8
  },
  stats: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10
  }
});
