import React, { useCallback, useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  cancelInterview,
  completeInterview,
  getInterview,
  getInterviewFeedback,
  submitFeedback,
  type SubmitInterviewFeedbackInput
} from "@api/interviewsApi";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { AppTextInput } from "@components/ui/AppTextInput";
import { KeyboardAwareScrollView } from "@components/ui/KeyboardAwareScrollView";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import { theme } from "@theme/theme";

const RECOMMENDATIONS = ["Hire", "Maybe", "No Hire"] as const;
type Recommendation = SubmitInterviewFeedbackInput["recommendation"];

function formatScheduledAt(value?: string): string {
  if (value == null || value === "") return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function DetailField({ label, value }: { label: string; value?: string | null }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{value?.trim() ? value : "—"}</Text>
    </View>
  );
}

export const InterviewDetailScreen: React.FC = () => {
  const { interviewId } = useRoute<RouteProp<RootStackParamList, "InterviewDetail">>().params;
  const queryClient = useQueryClient();
  const {
    canCancelInterview,
    canCompleteInterview,
    canSubmitInterviewFeedback
  } = usePermissions();

  const [showFeedbackForm, setShowFeedbackForm] = useState(false);
  const [rating, setRating] = useState("3");
  const [recommendation, setRecommendation] = useState<Recommendation>("Maybe");
  const [strengths, setStrengths] = useState("");
  const [weaknesses, setWeaknesses] = useState("");
  const [feedbackNotes, setFeedbackNotes] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["interview", interviewId],
    queryFn: () => getInterview(interviewId)
  });

  const { data: feedbackData } = useQuery({
    queryKey: ["interview-feedback", interviewId],
    queryFn: () => getInterviewFeedback(interviewId)
  });

  const invalidate = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["interview", interviewId] });
    void queryClient.invalidateQueries({ queryKey: ["interview-feedback", interviewId] });
    void queryClient.invalidateQueries({ queryKey: ["interviews"] });
  }, [interviewId, queryClient]);

  const cancelMutation = useMutationFeedback({
    mutationFn: () => cancelInterview(interviewId),
    successMessage: "Interview cancelled",
    onSuccess: invalidate
  });

  const completeMutation = useMutationFeedback({
    mutationFn: () => completeInterview(interviewId),
    successMessage: "Interview marked complete",
    onSuccess: invalidate
  });

  const feedbackMutation = useMutationFeedback({
    mutationFn: () =>
      submitFeedback(interviewId, {
        rating: Number(rating) || 1,
        recommendation,
        strengths: strengths.trim() || undefined,
        weaknesses: weaknesses.trim() || undefined,
        notes: feedbackNotes.trim() || undefined
      }),
    successMessage: "Feedback submitted",
    onSuccess: () => {
      setShowFeedbackForm(false);
      invalidate();
    }
  });

  const status = data?.status ?? "";
  const isScheduled = status === "Scheduled" || status === "Rescheduled";
  const isCompleted = status === "Completed";
  const isCancelled = status === "Cancelled";

  const canCancel = canCancelInterview && isScheduled && !isCancelled;
  const canComplete = canCompleteInterview && isScheduled && !isCancelled;
  const canFeedback =
    canSubmitInterviewFeedback && !isCancelled && (isScheduled || isCompleted);

  const existingFeedback = feedbackData?.feedback ?? [];
  const scheduledLabel = useMemo(
    () => (data?.scheduledAt != null ? formatScheduledAt(data.scheduledAt) : "—"),
    [data?.scheduledAt]
  );

  const handleCancel = useCallback(() => {
    Alert.alert("Cancel interview?", "This will mark the interview as cancelled.", [
      { text: "No", style: "cancel" },
      { text: "Cancel interview", style: "destructive", onPress: () => cancelMutation.mutate(undefined) }
    ]);
  }, [cancelMutation]);

  const handleComplete = useCallback(() => {
    Alert.alert("Complete interview?", "Mark this interview as completed?", [
      { text: "No", style: "cancel" },
      { text: "Complete", onPress: () => completeMutation.mutate(undefined) }
    ]);
  }, [completeMutation]);

  const handleSubmitFeedback = useCallback(() => {
    const ratingNum = Number(rating);
    if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      Alert.alert("Validation", "Rating must be between 1 and 5.");
      return;
    }
    feedbackMutation.mutate(undefined);
  }, [feedbackMutation, rating]);

  if (isLoading || data == null) {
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
      >
        <ScreenHeader title="Interview" subtitle={data.candidateName} icon="people-outline" />

        <AppCard>
          <DetailField label="Job" value={data.jobTitle} />
          <DetailField label="Type" value={data.type} />
          <DetailField label="Status" value={data.status} />
          <DetailField label="Scheduled" value={scheduledLabel} />
          <DetailField label="Duration" value={data.duration != null ? `${data.duration} min` : undefined} />
          <DetailField label="Round" value={data.round != null ? String(data.round) : undefined} />
          <DetailField label="Location" value={data.location} />
          <DetailField label="Meeting link" value={data.meetingLink} />
          <DetailField label="Notes" value={data.notes} />
        </AppCard>

        {(canCancel || canComplete || canFeedback) && (
          <AppCard style={styles.actionsCard}>
            {canCancel ? (
              <AppButton
                label="Cancel interview"
                variant="outline"
                onPress={handleCancel}
                loading={cancelMutation.isPending}
              />
            ) : null}
            {canComplete ? (
              <AppButton
                label="Mark complete"
                onPress={handleComplete}
                loading={completeMutation.isPending}
              />
            ) : null}
            {canFeedback ? (
              <AppButton
                label={showFeedbackForm ? "Hide feedback form" : "Submit feedback"}
                variant="outline"
                onPress={() => setShowFeedbackForm(prev => !prev)}
              />
            ) : null}
          </AppCard>
        )}

        {showFeedbackForm && canFeedback ? (
          <AppCard>
            <Text style={styles.sectionTitle}>Feedback</Text>
            <AppTextInput
              label="Rating (1–5) *"
              value={rating}
              onChangeText={setRating}
              keyboardType="number-pad"
            />

            <Text style={styles.fieldLabel}>Recommendation</Text>
            <View style={styles.chipRow}>
              {RECOMMENDATIONS.map(option => {
                const active = recommendation === option;
                return (
                  <Pressable
                    key={option}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setRecommendation(option)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{option}</Text>
                  </Pressable>
                );
              })}
            </View>

            <AppTextInput label="Strengths" value={strengths} onChangeText={setStrengths} multiline />
            <AppTextInput label="Weaknesses" value={weaknesses} onChangeText={setWeaknesses} multiline />
            <AppTextInput label="Notes" value={feedbackNotes} onChangeText={setFeedbackNotes} multiline />

            <AppButton
              label="Submit feedback"
              onPress={handleSubmitFeedback}
              loading={feedbackMutation.isPending}
            />
          </AppCard>
        ) : null}

        {existingFeedback.length > 0 ? (
          <AppCard>
            <Text style={styles.sectionTitle}>Submitted feedback</Text>
            {existingFeedback.map(item => (
              <View key={item.id} style={styles.feedbackBlock}>
                <Text style={styles.feedbackTitle}>
                  {item.interviewerName ?? "Interviewer"} · {item.recommendation ?? "—"}
                </Text>
                <Text style={styles.feedbackMeta}>
                  Rating {item.rating ?? "—"}
                  {item.interviewerEmail ? ` · ${item.interviewerEmail}` : ""}
                </Text>
                {item.strengths ? <Text style={styles.feedbackBody}>Strengths: {item.strengths}</Text> : null}
                {item.weaknesses ? (
                  <Text style={styles.feedbackBody}>Weaknesses: {item.weaknesses}</Text>
                ) : null}
                {item.notes ? <Text style={styles.feedbackBody}>Notes: {item.notes}</Text> : null}
              </View>
            ))}
          </AppCard>
        ) : null}
      </KeyboardAwareScrollView>
    </ScreenLayout>
  );
};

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
    color: theme.colors.text,
    lineHeight: 22
  },
  actionsCard: {
    marginTop: theme.spacing(3),
    gap: theme.spacing(2)
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(2)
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
  feedbackBlock: {
    marginBottom: theme.spacing(3),
    paddingBottom: theme.spacing(2),
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border
  },
  feedbackTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.text
  },
  feedbackMeta: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing(0.5)
  },
  feedbackBody: {
    fontSize: 14,
    color: theme.colors.text,
    marginTop: theme.spacing(1),
    lineHeight: 20
  }
});
