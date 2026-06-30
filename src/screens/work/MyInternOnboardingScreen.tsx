import React, { useCallback } from "react";
import { Alert, RefreshControl, Text, View } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getApiErrorMessage } from "@api/client";
import { listInternChecklist, patchOnboardingTaskStatus } from "@api/onboardingApi";
import { AppCard } from "@components/ui/AppCard";
import { DashboardSection } from "@components/dashboard/DashboardSection";
import { DashboardHero } from "@components/dashboard/DashboardHero";
import { dashboardLayout } from "@components/dashboard/dashboardLayout";
import { KpiCard } from "@components/dashboard/KpiCard";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenQueryState } from "@components/ui/ScreenQueryState";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { SimpleListRow } from "@components/ui/SimpleListRow";
import { MODULE_PALETTE } from "@config/dashboardPalette";
import { useAuth } from "@hooks/useAuth";
import { useMutationFeedback } from "@hooks/useMutationFeedback";

const palette = MODULE_PALETTE.onboarding;
const WEEK_ACCENTS = ["#9333EA", "#2563EB", "#0D9488", "#F59E0B", "#E11D48", "#059669"];

export const MyInternOnboardingScreen: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id ?? "";

  const { data, isLoading, isRefetching, isError, error, refetch } = useQuery({
    queryKey: ["my-onboarding-checklist", userId],
    queryFn: () => listInternChecklist(userId),
    enabled: userId !== ""
  });

  const invalidate = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["my-onboarding-checklist", userId] });
  }, [queryClient, userId]);

  const markDoneMutation = useMutationFeedback({
    mutationFn: (taskId: string) => patchOnboardingTaskStatus(taskId, "done"),
    successMessage: "Task marked done",
    errorMessage: "Could not update task",
    onSuccess: invalidate
  });

  const handlePress = useCallback(
    (taskId: string, title: string, status?: string) => {
      if (status === "done") return;
      Alert.alert("Mark task done", `Mark "${title}" as complete?`, [
        { text: "Cancel", style: "cancel" },
        { text: "Mark done", onPress: () => markDoneMutation.mutate(taskId) }
      ]);
    },
    [markDoneMutation]
  );

  const progress = data?.progress;
  const weeks = data?.weeks ?? [];
  const completionPct =
    progress != null && progress.total > 0
      ? Math.round((progress.done / progress.total) * 100)
      : 0;

  return (
    <ScreenQueryState
      isLoading={isLoading}
      isError={isError}
      errorMessage={getApiErrorMessage(error, "Could not load your onboarding checklist.")}
      onRetry={() => void refetch()}
    >
      <ScreenLayout>
        <ScreenScrollView
          contentContainerStyle={dashboardLayout.contentPadded}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => void refetch()}
              tintColor={palette.primary}
            />
          }
        >
          <ScreenHeader title="My Program" subtitle="Onboarding checklist" icon="rocket-outline" />

          {progress != null ? (
            <>
              <DashboardHero
                icon="checkbox"
                eyebrow="Your progress"
                value={`${completionPct}%`}
                hint={`${progress.done} of ${progress.total} tasks complete`}
                palette={palette}
              />
              <View style={dashboardLayout.kpiRow}>
                <KpiCard
                  label="Done"
                  value={String(progress.done)}
                  subtitle="Completed tasks"
                  accent="#059669"
                  tint="#059669"
                />
                <KpiCard
                  label="Total"
                  value={String(progress.total)}
                  subtitle="Assigned tasks"
                  accent={palette.primary}
                  tint={palette.primary}
                />
                <KpiCard
                  label="Complete"
                  value={`${completionPct}%`}
                  subtitle="Overall progress"
                  accent={palette.dark}
                  tint={palette.dark}
                />
              </View>
            </>
          ) : null}

          {weeks.length === 0 ? (
            <AppCard>
              <Text style={dashboardLayout.inlineEmpty}>No onboarding tasks assigned yet.</Text>
            </AppCard>
          ) : (
            weeks.map((week, weekIndex) => {
              const label =
                week.weekLabel ??
                (week.programWeek != null ? `Week ${week.programWeek}` : "Tasks");
              const accent = WEEK_ACCENTS[weekIndex % WEEK_ACCENTS.length];
              return (
                <DashboardSection
                  key={`${week.programWeek ?? week.week ?? label}`}
                  title={week.weekTheme != null ? `${label} · ${week.weekTheme}` : label}
                  accentColor={accent}
                >
                  {week.tasks.map(task => (
                    <SimpleListRow
                      key={task.id}
                      title={task.title}
                      subtitle={task.dueDate ?? task.description}
                      status={task.status}
                      onPress={
                        task.status !== "done"
                          ? () => handlePress(task.id, task.title, task.status)
                          : undefined
                      }
                    />
                  ))}
                </DashboardSection>
              );
            })
          )}
        </ScreenScrollView>
      </ScreenLayout>
    </ScreenQueryState>
  );
};
