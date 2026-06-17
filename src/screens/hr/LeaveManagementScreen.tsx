import React, { useCallback } from "react";
import { Alert } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { decideLeaveRequest, listPendingApprovals } from "@api/leaveApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";
import { usePermissions } from "@hooks/usePermissions";
import { EmptyState } from "@components/ui/EmptyState";
import { ScreenLayout } from "@components/ui/ScreenLayout";

export const LeaveManagementScreen: React.FC = () => {
  const { canViewLeaveManagement, canApproveLeave } = usePermissions();
  const queryClient = useQueryClient();
  const { data = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ["leave-pending"],
    queryFn: listPendingApprovals,
    enabled: canViewLeaveManagement
  });

  const decisionMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "Approved" | "Rejected" }) =>
      decideLeaveRequest(id, status),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["leave-pending"] })
  });

  const onPressItem = useCallback(
    (id: string) => {
      if (!canApproveLeave) return;
      Alert.alert("Leave decision", "Approve or reject this request?", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reject",
          style: "destructive",
          onPress: () => decisionMutation.mutate({ id, status: "Rejected" })
        },
        { text: "Approve", onPress: () => decisionMutation.mutate({ id, status: "Approved" }) }
      ]);
    },
    [canApproveLeave, decisionMutation]
  );

  if (!canViewLeaveManagement) {
    return (
      <ScreenLayout>
        <EmptyState title="No access" message="Leave management permission required." />
      </ScreenLayout>
    );
  }

  return (
    <EntityListScreen
      title="Leave Management"
      subtitle="Pending approvals"
      icon="calendar-number-outline"
      items={data.map(r => ({
        id: r.id,
        title: r.requesterName ?? "Leave request",
        subtitle: `${r.leaveTypeCode ?? ""} · ${r.startDate ?? ""} → ${r.endDate ?? ""}`,
        meta: r.status
      }))}
      isLoading={isLoading}
      isRefetching={isRefetching}
      onRefresh={() => void refetch()}
      onPressItem={onPressItem}
      emptyTitle="No pending leaves"
      emptyMessage="Team leave requests awaiting approval will appear here."
    />
  );
};
