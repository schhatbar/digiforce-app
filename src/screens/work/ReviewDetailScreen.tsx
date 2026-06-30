import React, { useMemo } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  archiveReview,
  getReview,
  markNoShow,
  startReview,
  submitReview
} from "@api/reviewsApi";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { DashboardSection } from "@components/dashboard/DashboardSection";
import { KeyboardAwareScrollView } from "@components/ui/KeyboardAwareScrollView";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenQueryState } from "@components/ui/ScreenQueryState";
import { SimpleListRow } from "@components/ui/SimpleListRow";
import { StatusChip } from "@components/ui/StatusChip";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import { displayText, formatStatusLabel } from "@utils/displayValue";
import { theme } from "@theme/theme";

function formatEventWhen(value: unknown): string {
  const text = displayText(value, "");
  if (text === "") return "";
  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) return text;
  return parsed.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export const ReviewDetailScreen: React.FC = () => {
  const { reviewId, team } =
    useRoute<RouteProp<RootStackParamList, "ReviewDetail">>().params;
  const queryClient = useQueryClient();
  const { canEditReview, canSubmitReview, canManageTeamReviews } = usePermissions();

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["review", reviewId],
    queryFn: () => getReview(reviewId)
  });

  const cycle = data?.cycle ?? {};
  const employeeName = useMemo(() => {
    const employee = data?.employee as Record<string, unknown> | null | undefined;
    return displayText(employee?.fullName ?? employee?.name, "");
  }, [data?.employee]);

  const managerName = useMemo(() => {
    const manager = data?.manager as Record<string, unknown> | null | undefined;
    return displayText(manager?.fullName ?? manager?.name, "");
  }, [data?.manager]);

  const title = displayText(cycle.title ?? cycle.monthKey, "Review");
  const status = cycle.status != null ? displayText(cycle.status) : undefined;
  const state = cycle.state != null ? displayText(cycle.state) : undefined;

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["review", reviewId] });
    void queryClient.invalidateQueries({ queryKey: ["my-reviews"] });
    void queryClient.invalidateQueries({ queryKey: ["team-reviews"] });
  };

  const startMutation = useMutationFeedback({
    mutationFn: () => startReview(reviewId),
    successMessage: "Review started",
    errorMessage: "Could not start review",
    onSuccess: invalidate
  });

  const submitMutation = useMutationFeedback({
    mutationFn: () => submitReview(reviewId),
    successMessage: "Review submitted",
    errorMessage: "Could not submit review",
    onSuccess: invalidate
  });

  const archiveMutation = useMutationFeedback({
    mutationFn: () => archiveReview(reviewId),
    successMessage: "Review archived",
    errorMessage: "Could not archive review",
    onSuccess: invalidate
  });

  const noShowMutation = useMutationFeedback({
    mutationFn: () => markNoShow(reviewId),
    successMessage: "Marked as no-show",
    errorMessage: "Could not mark no-show",
    onSuccess: invalidate
  });

  const isArchived = state === "archived";
  const canStart = canEditReview && !isArchived && state === "pending";
  const canSubmitReviewNow =
    canSubmitReview && !isArchived && state !== "submitted" && state !== "archived";

  const goals = data?.goals ?? [];
  const skills = data?.skills ?? [];
  const events = data?.events ?? [];
  const actionItems = data?.actionItems ?? [];

  return (
    <ScreenQueryState
      isLoading={isLoading}
      isError={isError}
      errorMessage={error instanceof Error ? error.message : "Could not load review."}
      onRetry={() => void refetch()}
    >
      <ScreenLayout variant="content">
        <KeyboardAwareScrollView
          contentContainerStyle={styles.content}
        >
          <ScreenHeader
            title={title}
            subtitle={employeeName || (team ? "Team review" : "My review")}
          />

          <AppCard>
            {employeeName ? <DetailField label="Employee" value={employeeName} /> : null}
            {managerName ? <DetailField label="Manager" value={managerName} /> : null}
            <View style={styles.statusRow}>
              <DetailField label="State" value={state} />
              {state ? <StatusChip status={state} /> : null}
            </View>
            {status ? <DetailField label="Status" value={status} /> : null}
            {cycle.monthKey != null ? (
              <DetailField label="Month" value={displayText(cycle.monthKey)} />
            ) : null}
            {cycle.dueAt != null ? (
              <DetailField label="Due" value={formatEventWhen(cycle.dueAt)} />
            ) : null}
            {cycle.submittedAt != null ? (
              <DetailField label="Submitted" value={formatEventWhen(cycle.submittedAt)} />
            ) : null}
          </AppCard>

          <DashboardSection title={`Goals (${goals.length})`}>
            {goals.length === 0 ? (
              <Text style={styles.muted}>No goals recorded.</Text>
            ) : (
              goals.map((goal, index) => {
                const g = goal as Record<string, unknown>;
                const id = String(g._id ?? g.id ?? index);
                return (
                  <View key={id} style={styles.itemRow}>
                    <Text style={styles.itemTitle}>{displayText(g.text)}</Text>
                    <StatusChip status={g.status} />
                    {g.managerNote != null && displayText(g.managerNote, "") !== "" ? (
                      <Text style={styles.itemMeta}>Note: {displayText(g.managerNote)}</Text>
                    ) : null}
                  </View>
                );
              })
            )}
          </DashboardSection>

          <DashboardSection title={`Skills (${skills.length})`}>
            {skills.length === 0 ? (
              <Text style={styles.muted}>No skills listed.</Text>
            ) : (
              skills.map((skill, index) => {
                const s = skill as Record<string, unknown>;
                const verification = s.verification as Record<string, unknown> | undefined;
                const id = String(s._id ?? s.id ?? index);
                return (
                  <View key={id} style={styles.itemRow}>
                    <Text style={styles.itemTitle}>{displayText(s.rawInput ?? s.normalizedInput)}</Text>
                    <StatusChip
                      status={verification?.status ?? "pending"}
                      label={
                        verification?.status != null
                          ? formatStatusLabel(String(verification.status))
                          : "Pending"
                      }
                    />
                    {s.matchType != null && String(s.matchType) !== "none" ? (
                      <Text style={styles.itemMeta}>Match: {formatStatusLabel(String(s.matchType))}</Text>
                    ) : null}
                  </View>
                );
              })
            )}
          </DashboardSection>

          {actionItems.length > 0 ? (
            <DashboardSection title={`Action items (${actionItems.length})`}>
              {actionItems.map((item, index) => {
                const a = item as Record<string, unknown>;
                const id = String(a._id ?? a.id ?? index);
                return (
                  <SimpleListRow
                    key={id}
                    title={displayText(a.text ?? a.title)}
                    subtitle={displayText(a.ownerNote ?? a.note, "") || undefined}
                    meta={a.status != null ? displayText(a.status) : undefined}
                  />
                );
              })}
            </DashboardSection>
          ) : null}

          <DashboardSection title={`Timeline (${events.length})`}>
            {events.length === 0 ? (
              <Text style={styles.muted}>No events yet.</Text>
            ) : (
              events.map((event, index) => {
                const e = event as Record<string, unknown>;
                const id = String(e._id ?? e.id ?? index);
                return (
                  <SimpleListRow
                    key={id}
                    title={formatStatusLabel(displayText(e.type, "Event"))}
                    subtitle={formatEventWhen(e.createdAt) || undefined}
                  />
                );
              })
            )}
          </DashboardSection>

          <View style={styles.actions}>
            {canStart ? (
              <AppButton
                label="Start"
                onPress={() => startMutation.mutate(undefined)}
                loading={startMutation.isPending}
              />
            ) : null}
            {canSubmitReviewNow ? (
              <AppButton
                label="Submit"
                onPress={() => submitMutation.mutate(undefined)}
                loading={submitMutation.isPending}
              />
            ) : null}
            {team && canManageTeamReviews ? (
              <>
                <AppButton
                  label="Archive"
                  variant="outline"
                  onPress={() =>
                    Alert.alert("Archive review", "Archive this review cycle?", [
                      { text: "Cancel", style: "cancel" },
                      { text: "Archive", onPress: () => archiveMutation.mutate(undefined) }
                    ])
                  }
                  loading={archiveMutation.isPending}
                />
                <AppButton
                  label="No-show"
                  variant="outline"
                  onPress={() =>
                    Alert.alert("Mark no-show", "Mark this review as no-show?", [
                      { text: "Cancel", style: "cancel" },
                      { text: "Confirm", onPress: () => noShowMutation.mutate(undefined) }
                    ])
                  }
                  loading={noShowMutation.isPending}
                />
              </>
            ) : null}
          </View>
        </KeyboardAwareScrollView>
      </ScreenLayout>
    </ScreenQueryState>
  );
};

function DetailField({ label, value }: { label: string; value?: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{displayText(value)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing(3)
  },
  field: {
    marginBottom: theme.spacing(3)
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    textTransform: "uppercase",
    marginBottom: theme.spacing(0.5)
  },
  fieldValue: {
    fontSize: 16,
    color: theme.colors.text
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: theme.spacing(2)
  },
  itemRow: {
    marginBottom: theme.spacing(2),
    gap: theme.spacing(1)
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: theme.colors.text
  },
  itemMeta: {
    fontSize: 13,
    color: theme.colors.textSecondary
  },
  muted: {
    fontSize: 14,
    color: theme.colors.textSecondary
  },
  actions: {
    marginTop: theme.spacing(3),
    gap: theme.spacing(2)
  }
});
