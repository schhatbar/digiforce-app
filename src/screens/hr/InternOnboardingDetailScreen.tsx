import React from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  listInternChecklist,
  patchOnboardingTaskStatus,
  type OnboardingTaskRow
} from "@api/onboardingApi";
import { AppCard } from "@components/ui/AppCard";
import { KeyboardAwareScrollView } from "@components/ui/KeyboardAwareScrollView";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { SimpleListRow } from "@components/ui/SimpleListRow";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import type { RootStackParamList } from "@navigation/routes";
import { theme } from "@theme/theme";

function OnboardingTaskRowItem({
  task,
  onMarkedDone
}: {
  task: OnboardingTaskRow;
  onMarkedDone: () => void;
}) {
  const isDone = task.status === "done";

  const markDoneMutation = useMutationFeedback({
    mutationFn: () => patchOnboardingTaskStatus(task.id, "done"),
    successMessage: "Task marked done",
    errorMessage: "Could not update task",
    onSuccess: onMarkedDone
  });

  return (
    <SimpleListRow
      title={task.title}
      subtitle={task.description ?? task.dueDate}
      status={task.status}
      onPress={
        !isDone
          ? () =>
              Alert.alert("Mark task done", `Mark "${task.title}" as complete?`, [
                { text: "Cancel", style: "cancel" },
                { text: "Mark done", onPress: () => markDoneMutation.mutate(undefined) }
              ])
          : undefined
      }
    />
  );
}

export const InternOnboardingDetailScreen: React.FC = () => {
  const { userId, name } =
    useRoute<RouteProp<RootStackParamList, "InternOnboardingDetail">>().params;
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["intern-checklist", userId],
    queryFn: () => listInternChecklist(userId)
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["intern-checklist", userId] });
    void queryClient.invalidateQueries({ queryKey: ["onboarding-interns"] });
    void queryClient.invalidateQueries({ queryKey: ["onboarding-team-stats"] });
  };

  if (isLoading) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  const progress = data?.progress;
  const weeks = data?.weeks ?? [];

  return (
    <ScreenLayout variant="content">
      <KeyboardAwareScrollView
        contentContainerStyle={styles.content}
      >
        <ScreenHeader
          title={name ?? "Intern onboarding"}
          subtitle={
            progress != null ? `${progress.done} / ${progress.total} complete` : undefined
          }
        />

        {weeks.length === 0 ? (
          <Text style={styles.emptyText}>No checklist tasks found.</Text>
        ) : (
          weeks.map(week => (
            <View key={`${week.programWeek ?? week.week ?? week.weekLabel}`} style={styles.weekSection}>
              <Text style={styles.weekTitle}>
                {week.weekLabel ?? week.weekTheme ?? `Week ${week.programWeek ?? week.week ?? ""}`}
              </Text>
              {week.tasks.map(task => (
                <OnboardingTaskRowItem key={task.id} task={task} onMarkedDone={invalidate} />
              ))}
            </View>
          ))
        )}

        {progress != null ? (
          <AppCard style={styles.progressCard}>
            <Text style={styles.progressText}>
              Progress: {progress.done} of {progress.total} tasks done
            </Text>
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
  emptyText: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    textAlign: "center",
    paddingVertical: theme.spacing(4)
  },
  weekSection: {
    marginBottom: theme.spacing(3)
  },
  weekTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(2)
  },
  progressCard: {
    marginTop: theme.spacing(2)
  },
  progressText: {
    fontSize: 14,
    color: theme.colors.text,
    fontWeight: "600"
  }
});
