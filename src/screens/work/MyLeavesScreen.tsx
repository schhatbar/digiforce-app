import React, { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  RefreshControl,
  StyleSheet,
  Switch,
  Text,
  View
} from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  applyLeave,
  cancelLeaveRequest,
  listLeaveBalances,
  listMyLeaves,
  previewLeaveRequest,
  type LeaveRequestRow
} from "@api/leaveApi";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { AppDatePicker } from "@components/ui/AppDatePicker";
import { AppTextInput } from "@components/ui/AppTextInput";
import { KeyboardAwareScrollView } from "@components/ui/KeyboardAwareScrollView";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { SimpleListRow } from "@components/ui/SimpleListRow";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { usePermissions } from "@hooks/usePermissions";
import { formatDateIso } from "@utils/dateFormat";
import { theme } from "@theme/theme";

const LEAVE_TYPE_CHIPS = [
  { code: "CL", label: "CL" },
  { code: "SL", label: "SL" },
  { code: "EL", label: "EL" },
  { code: "AL", label: "AL" },
  { code: "PL", label: "PL" },
  { code: "CO", label: "CO" },
  { code: "LWP", label: "LWP" }
] as const;

const currentYear = new Date().getFullYear();

function formatLeaveRange(start?: string, end?: string): string {
  const startLabel = start ?? "—";
  const endLabel = end ?? startLabel;
  return startLabel === endLabel ? startLabel : `${startLabel} → ${endLabel}`;
}

export const MyLeavesScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const { canApplyLeave } = usePermissions();

  const [leaveTypeCode, setLeaveTypeCode] = useState("CL");
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [isHalfDay, setIsHalfDay] = useState(false);
  const [halfDaySession, setHalfDaySession] = useState<"AM" | "PM">("AM");
  const [reason, setReason] = useState("");

  const startIso = startDate != null ? formatDateIso(startDate) : "";
  const endIso =
    leaveTypeCode === "EL"
      ? startIso
      : endDate != null
        ? formatDateIso(endDate)
        : startIso;

  const {
    data: leaves = [],
    isLoading,
    isRefetching,
    refetch: refetchLeaves
  } = useQuery({
    queryKey: ["my-leaves"],
    queryFn: listMyLeaves
  });

  const { data: balanceData, refetch: refetchBalances } = useQuery({
    queryKey: ["leave-balances", currentYear],
    queryFn: () => listLeaveBalances(currentYear)
  });

  const previewEnabled = startIso !== "" && endIso !== "" && endIso >= startIso;
  const { data: preview } = useQuery({
    queryKey: ["leave-preview", leaveTypeCode, startIso, endIso, isHalfDay],
    queryFn: () =>
      previewLeaveRequest({
        leaveTypeCode,
        startDate: startIso,
        endDate: endIso,
        isHalfDay: isHalfDay || undefined
      }),
    enabled: previewEnabled
  });

  const applyMutation = useMutationFeedback({
    mutationFn: () =>
      applyLeave({
        leaveTypeCode,
        startDate: startIso,
        endDate: endIso,
        isHalfDay: isHalfDay || undefined,
        halfDaySession: isHalfDay ? halfDaySession : undefined,
        reason: reason.trim() || undefined
      }),
    successMessage: "Leave request submitted",
    onSuccess: () => {
      setReason("");
      setStartDate(null);
      setEndDate(null);
      setIsHalfDay(false);
      setHalfDaySession("AM");
      void queryClient.invalidateQueries({ queryKey: ["my-leaves"] });
      void queryClient.invalidateQueries({ queryKey: ["leave-balances", currentYear] });
    }
  });

  const cancelMutation = useMutationFeedback({
    mutationFn: cancelLeaveRequest,
    successMessage: "Leave request cancelled",
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["my-leaves"] });
      void queryClient.invalidateQueries({ queryKey: ["leave-balances", currentYear] });
    }
  });

  const previewUnits = useMemo(() => {
    if (preview?.units != null) return preview.units;
    if (isHalfDay) return 0.5;
    return undefined;
  }, [preview?.units, isHalfDay]);

  const handleLeaveTypeChange = useCallback((code: string) => {
    setLeaveTypeCode(code);
    if (code === "EL") {
      setIsHalfDay(false);
      setEndDate(null);
    }
  }, []);

  const handleStartDateChange = useCallback(
    (date: Date) => {
      setStartDate(date);
      if (leaveTypeCode === "EL") {
        setEndDate(date);
        return;
      }
      if (endDate != null && formatDateIso(endDate) < formatDateIso(date)) {
        setEndDate(date);
      }
    },
    [endDate, leaveTypeCode]
  );

  const handleApply = useCallback(() => {
    if (!startIso) {
      Alert.alert("Validation", "Start date is required.");
      return;
    }
    if (!endIso || endIso < startIso) {
      Alert.alert("Validation", "End date must be on or after start date.");
      return;
    }
    if (leaveTypeCode === "EL" && !reason.trim()) {
      Alert.alert("Validation", "Reason is required for emergency leave.");
      return;
    }
    applyMutation.mutate(undefined);
  }, [applyMutation, endIso, leaveTypeCode, reason, startIso]);

  const showLeaveDetail = useCallback(
    (row: LeaveRequestRow) => {
      const lines = [
        `Type: ${row.leaveTypeCode ?? "—"}`,
        `Dates: ${formatLeaveRange(row.startDate, row.endDate)}`,
        `Status: ${row.status ?? "—"}`,
        row.units != null ? `Units: ${row.units}` : null,
        row.isHalfDay ? `Half day (${row.halfDaySession ?? "—"})` : null,
        row.reason ? `Reason: ${row.reason}` : null,
        row.decisionNote ? `Decision note: ${row.decisionNote}` : null
      ].filter(Boolean);

      const buttons: { text: string; style?: "cancel" | "destructive"; onPress?: () => void }[] = [
        { text: "Close", style: "cancel" }
      ];

      if (row.status === "Pending" && canApplyLeave) {
        buttons.unshift({
          text: "Cancel request",
          style: "destructive",
          onPress: () => {
            Alert.alert("Cancel leave?", "This will withdraw your pending request.", [
              { text: "No", style: "cancel" },
              {
                text: "Cancel request",
                style: "destructive",
                onPress: () => cancelMutation.mutate(row.id)
              }
            ]);
          }
        });
      }

      Alert.alert(row.leaveTypeCode ?? "Leave request", lines.join("\n"), buttons);
    },
    [canApplyLeave, cancelMutation]
  );

  const onRefresh = useCallback(() => {
    void refetchLeaves();
    void refetchBalances();
  }, [refetchBalances, refetchLeaves]);

  if (isLoading) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout variant="content">
      <KeyboardAwareScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={onRefresh} tintColor={theme.colors.primary} />
        }
      >
        <ScreenHeader title="My Leaves" subtitle="Apply and track your requests" icon="calendar-outline" />

        {canApplyLeave ? (
          <AppCard style={styles.section}>
            <Text style={styles.sectionTitle}>Apply for leave</Text>
            <Text style={styles.fieldLabel}>Leave type</Text>
            <View style={styles.chipRow}>
              {LEAVE_TYPE_CHIPS.map(type => {
                const active = leaveTypeCode === type.code;
                return (
                  <Pressable
                    key={type.code}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => handleLeaveTypeChange(type.code)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{type.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            <AppDatePicker label="Start date" value={startDate} onChange={handleStartDateChange} />
            {leaveTypeCode !== "EL" ? (
              <AppDatePicker
                label="End date"
                value={endDate}
                onChange={setEndDate}
                minimumDate={startDate ?? undefined}
              />
            ) : null}

            {leaveTypeCode !== "EL" ? (
              <View style={styles.halfDayRow}>
                <Text style={styles.halfDayLabel}>Half day</Text>
                <Switch
                  value={isHalfDay}
                  onValueChange={setIsHalfDay}
                  trackColor={{ false: theme.colors.border, true: theme.colors.primaryLight }}
                  thumbColor={isHalfDay ? theme.colors.primary : theme.colors.surface}
                />
              </View>
            ) : null}

            {isHalfDay && leaveTypeCode !== "EL" ? (
              <>
                <Text style={styles.fieldLabel}>Session</Text>
                <View style={styles.chipRow}>
                  {(["AM", "PM"] as const).map(session => {
                    const active = halfDaySession === session;
                    return (
                      <Pressable
                        key={session}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => setHalfDaySession(session)}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>{session}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            ) : null}

            {previewEnabled && previewUnits != null ? (
              <Text style={styles.previewText}>
                Preview: {previewUnits} day{previewUnits === 1 ? "" : "s"}
                {preview?.workingDaysUnits != null &&
                preview?.bridgedSpanUnits != null &&
                preview.workingDaysUnits !== preview.bridgedSpanUnits
                  ? ` (${preview.workingDaysUnits} working / ${preview.bridgedSpanUnits} bridged)`
                  : null}
              </Text>
            ) : null}

            <AppTextInput
              label={leaveTypeCode === "EL" ? "Reason *" : "Reason"}
              value={reason}
              onChangeText={setReason}
              multiline
            />

            <AppButton
              label="Submit request"
              onPress={handleApply}
              loading={applyMutation.isPending}
              disabled={!previewEnabled}
            />
          </AppCard>
        ) : null}

        {balanceData?.balances != null && balanceData.balances.length > 0 ? (
          <AppCard style={styles.section}>
            <Text style={styles.sectionTitle}>Balances ({balanceData.year})</Text>
            {balanceData.balances.map(balance => (
              <View key={balance.id} style={styles.balanceRow}>
                <Text style={styles.balanceCode}>{balance.leaveTypeCode}</Text>
                <Text style={styles.balanceMeta}>
                  Available {balance.available ?? "—"} · Used {balance.used ?? "—"} · Pending{" "}
                  {balance.pending ?? "—"}
                </Text>
              </View>
            ))}
          </AppCard>
        ) : null}

        <Text style={styles.sectionTitle}>My requests</Text>
        {leaves.length === 0 ? (
          <AppCard>
            <Text style={styles.emptyText}>No leave requests yet.</Text>
          </AppCard>
        ) : (
          leaves.map(row => (
            <SimpleListRow
              key={row.id}
              title={row.leaveTypeCode ?? "Leave"}
              subtitle={formatLeaveRange(row.startDate, row.endDate)}
              status={row.status}
              meta={row.units != null ? `${row.units} day${row.units === 1 ? "" : "s"}` : undefined}
              onPress={() => showLeaveDetail(row)}
            />
          ))
        )}
      </KeyboardAwareScrollView>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing(3)
  },
  section: {
    marginBottom: theme.spacing(3)
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(2)
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(1)
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2)
  },
  chip: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    backgroundColor: theme.colors.surface
  },
  chipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.text
  },
  chipTextActive: {
    color: "#FFFFFF"
  },
  halfDayRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: theme.spacing(2)
  },
  halfDayLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: theme.colors.text
  },
  previewText: {
    fontSize: 13,
    color: theme.colors.primaryDark,
    fontWeight: "600",
    marginBottom: theme.spacing(2)
  },
  balanceRow: {
    marginBottom: theme.spacing(2)
  },
  balanceCode: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.text
  },
  balanceMeta: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing(0.5)
  },
  emptyText: {
    fontSize: 14,
    color: theme.colors.textSecondary
  }
});
