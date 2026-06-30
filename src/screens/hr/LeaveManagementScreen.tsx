import React, { useCallback, useMemo, useState } from "react";
import {
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View
} from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  decideLeaveRequest,
  listPendingApprovals,
  listTeamLeaveRequests,
  type LeaveCountingMode,
  type LeaveRequestRow
} from "@api/leaveApi";
import { getApiErrorMessage } from "@api/client";
import { AppButton } from "@components/ui/AppButton";
import { BottomSheetModal } from "@components/ui/BottomSheetModal";
import { AppCard } from "@components/ui/AppCard";
import { AppTextInput } from "@components/ui/AppTextInput";
import { EmptyState } from "@components/ui/EmptyState";
import { ErrorState } from "@components/ui/ErrorState";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { SegmentedTabs } from "@components/ui/SegmentedTabs";
import { SimpleListRow } from "@components/ui/SimpleListRow";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { usePermissions } from "@hooks/usePermissions";
import { theme } from "@theme/theme";

type TabId = "pending" | "team";

function formatLeaveRange(start?: string, end?: string): string {
  const startLabel = start ?? "—";
  const endLabel = end ?? startLabel;
  return startLabel === endLabel ? startLabel : `${startLabel} → ${endLabel}`;
}

function leaveDetailLines(row: LeaveRequestRow): string[] {
  return [
    `Requester: ${row.requesterName ?? "—"}`,
    `Type: ${row.leaveTypeCode ?? "—"}`,
    `Dates: ${formatLeaveRange(row.startDate, row.endDate)}`,
    `Status: ${row.status ?? "—"}`,
    row.units != null ? `Units: ${row.units}` : null,
    row.workingDaysUnits != null ? `Working days: ${row.workingDaysUnits}` : null,
    row.bridgedSpanUnits != null ? `Bridged span: ${row.bridgedSpanUnits}` : null,
    row.isHalfDay ? `Half day (${row.halfDaySession ?? "—"})` : null,
    row.reason ? `Reason: ${row.reason}` : null
  ].filter((line): line is string => line != null);
}

export const LeaveManagementScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const { canViewLeaveManagement, canApproveLeave } = usePermissions();
  const [activeTab, setActiveTab] = useState<TabId>("pending");
  const [selectedLeave, setSelectedLeave] = useState<LeaveRequestRow | null>(null);
  const [decisionNote, setDecisionNote] = useState("");

  const {
    data: pending = [],
    isLoading: pendingLoading,
    isRefetching: pendingRefetching,
    isError: pendingError,
    error: pendingErr,
    refetch: refetchPending
  } = useQuery({
    queryKey: ["leave-pending"],
    queryFn: listPendingApprovals,
    enabled: canViewLeaveManagement && activeTab === "pending"
  });

  const {
    data: team = [],
    isLoading: teamLoading,
    isRefetching: teamRefetching,
    isError: teamError,
    error: teamErr,
    refetch: refetchTeam
  } = useQuery({
    queryKey: ["leave-team"],
    queryFn: () => listTeamLeaveRequests(),
    enabled: canViewLeaveManagement && activeTab === "team"
  });

  const decideMutation = useMutationFeedback({
    mutationFn: ({
      id,
      status,
      note,
      countingMode
    }: {
      id: string;
      status: "Approved" | "Rejected";
      note?: string;
      countingMode?: LeaveCountingMode;
    }) => decideLeaveRequest(id, status, note?.trim() || undefined, countingMode),
    successMessage: "Decision saved",
    onSuccess: () => {
      setSelectedLeave(null);
      setDecisionNote("");
      void queryClient.invalidateQueries({ queryKey: ["leave-pending"] });
      void queryClient.invalidateQueries({ queryKey: ["leave-team"] });
    }
  });

  const rows = activeTab === "pending" ? pending : team;
  const isLoading = activeTab === "pending" ? pendingLoading : teamLoading;
  const isRefetching = activeTab === "pending" ? pendingRefetching : teamRefetching;
  const isError = activeTab === "pending" ? pendingError : teamError;
  const loadError = activeTab === "pending" ? pendingErr : teamErr;

  const tabOptions = useMemo(
    () => [
      { id: "pending", label: "Pending", badge: pending.length },
      { id: "team", label: "Team" }
    ],
    [pending.length]
  );

  const openDecisionModal = useCallback(
    (row: LeaveRequestRow) => {
      if (activeTab === "pending" && !canApproveLeave) return;
      setSelectedLeave(row);
      setDecisionNote("");
    },
    [activeTab, canApproveLeave]
  );

  const submitDecision = useCallback(
    (
      status: "Approved" | "Rejected",
      countingMode?: LeaveCountingMode
    ) => {
      if (selectedLeave == null) return;
      decideMutation.mutate({
        id: selectedLeave.id,
        status,
        note: decisionNote,
        countingMode
      });
    },
    [decideMutation, decisionNote, selectedLeave]
  );

  const onRefresh = useCallback(() => {
    if (activeTab === "pending") {
      void refetchPending();
    } else {
      void refetchTeam();
    }
  }, [activeTab, refetchPending, refetchTeam]);

  if (!canViewLeaveManagement) {
    return (
      <ScreenLayout>
        <EmptyState title="No access" message="Leave management permission required." />
      </ScreenLayout>
    );
  }

  if (isLoading) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  if (isError && rows.length === 0) {
    return (
      <ScreenLayout>
        <ErrorState
          message={getApiErrorMessage(loadError, "Could not load leave requests.")}
          onRetry={onRefresh}
        />
      </ScreenLayout>
    );
  }

  const showDecisionActions = activeTab === "pending" && canApproveLeave && selectedLeave != null;
  const bridged = selectedLeave?.bridgedRuleApplied === true;

  return (
    <ScreenLayout variant="content">
      <ScreenScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={onRefresh} tintColor={theme.colors.primary} />
        }
      >
        <ScreenHeader
          title="Leave Management"
          subtitle="Review team leave requests"
          icon="calendar-number-outline"
        />

        <SegmentedTabs options={tabOptions} activeId={activeTab} onChange={id => setActiveTab(id as TabId)} />

        <View style={styles.listWrap}>
          {rows.length === 0 ? (
            <AppCard>
              <Text style={styles.emptyText}>
                {activeTab === "pending"
                  ? "No pending leave requests."
                  : "No team leave requests found."}
              </Text>
            </AppCard>
          ) : (
            rows.map(row => (
              <SimpleListRow
                key={row.id}
                title={row.requesterName ?? "Leave request"}
                subtitle={`${row.leaveTypeCode ?? ""} · ${formatLeaveRange(row.startDate, row.endDate)}`}
                status={row.status}
                meta={
                  row.bridgedRuleApplied && row.workingDaysUnits != null
                    ? `${row.workingDaysUnits}d working · bridged`
                    : row.units != null
                      ? `${row.units} unit${row.units === 1 ? "" : "s"}`
                      : undefined
                }
                onPress={() => {
                  if (activeTab === "pending" && canApproveLeave) {
                    openDecisionModal(row);
                  } else {
                    setSelectedLeave(row);
                    setDecisionNote("");
                  }
                }}
              />
            ))
          )}
        </View>
      </ScreenScrollView>

      <BottomSheetModal
        visible={selectedLeave != null}
        onClose={() => setSelectedLeave(null)}
        title={selectedLeave?.requesterName ?? "Leave request"}
        scrollable
        maxHeight="85%"
      >
        {selectedLeave != null
          ? leaveDetailLines(selectedLeave).map(line => (
              <Text key={line} style={styles.modalLine}>
                {line}
              </Text>
            ))
          : null}

        {showDecisionActions ? (
          <>
            <AppTextInput
              label="Decision note (optional)"
              value={decisionNote}
              onChangeText={setDecisionNote}
              multiline
            />

            {bridged ? (
              <>
                <Text style={styles.bridgedHint}>
                  Bridged leave rule applies — choose how to count days.
                </Text>
                <AppButton
                  label={`Approve bridged (${selectedLeave?.bridgedSpanUnits ?? selectedLeave?.units ?? "—"}d)`}
                  onPress={() => submitDecision("Approved", "BRIDGED_SPAN")}
                  loading={decideMutation.isPending}
                />
                <AppButton
                  label={`Approve working days (${selectedLeave?.workingDaysUnits ?? "—"}d)`}
                  variant="outline"
                  onPress={() => submitDecision("Approved", "WORKING_DAYS")}
                  loading={decideMutation.isPending}
                />
              </>
            ) : (
              <AppButton
                label="Approve"
                onPress={() => submitDecision("Approved")}
                loading={decideMutation.isPending}
              />
            )}

            <AppButton
              label="Reject"
              variant="outline"
              onPress={() => submitDecision("Rejected")}
              loading={decideMutation.isPending}
            />
          </>
        ) : (
          <AppButton label="Close" variant="outline" onPress={() => setSelectedLeave(null)} />
        )}
      </BottomSheetModal>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing(3)
  },
  listWrap: {
    marginTop: theme.spacing(3)
  },
  emptyText: {
    fontSize: 14,
    color: theme.colors.textSecondary
  },
  modalLine: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    lineHeight: 20
  },
  bridgedHint: {
    fontSize: 13,
    color: theme.colors.warning,
    fontWeight: "600"
  }
});
