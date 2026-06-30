import React, { useMemo } from "react";
import { RefreshControl, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { getOnboardingTeamStats, listOnboardingInterns } from "@api/onboardingApi";
import { DashboardSection, MiniStat } from "@components/dashboard/DashboardSection";
import { DashboardHero } from "@components/dashboard/DashboardHero";
import { dashboardLayout } from "@components/dashboard/dashboardLayout";
import { KpiCard } from "@components/dashboard/KpiCard";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenQueryState } from "@components/ui/ScreenQueryState";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { SimpleListRow } from "@components/ui/SimpleListRow";
import { MODULE_PALETTE, ONBOARDING_TASK_COLORS, paletteAccent } from "@config/dashboardPalette";
import type { RootStackParamList } from "@navigation/routes";
import { displayCountMap } from "@utils/displayValue";

const palette = MODULE_PALETTE.onboarding;

const TRACK_COLORS = ["#9333EA", "#2563EB", "#0D9488", "#F59E0B", "#E11D48", "#059669"];

export const InternOnboardingTeamScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    data: stats,
    isLoading: statsLoading,
    isError: statsError,
    isRefetching: statsRefetching,
    refetch: refetchStats,
    error: statsErr
  } = useQuery({
    queryKey: ["onboarding-team-stats"],
    queryFn: getOnboardingTeamStats
  });
  const {
    data: interns = [],
    isLoading: internsLoading,
    isRefetching: internsRefetching,
    refetch: refetchInterns
  } = useQuery({
    queryKey: ["onboarding-interns"],
    queryFn: listOnboardingInterns
  });

  const isLoading = statsLoading || internsLoading;
  const isRefetching = statsRefetching || internsRefetching;

  const trackRows = useMemo(() => displayCountMap(stats?.byTrack), [stats?.byTrack]);

  return (
    <ScreenQueryState
      isLoading={isLoading}
      isError={statsError}
      errorMessage={statsErr instanceof Error ? statsErr.message : "Could not load onboarding stats."}
      onRetry={() => {
        void refetchStats();
        void refetchInterns();
      }}
    >
      <ScreenLayout>
        <ScreenScrollView
          contentContainerStyle={dashboardLayout.contentPadded}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                void refetchStats();
                void refetchInterns();
              }}
              tintColor={palette.primary}
            />
          }
        >
          <ScreenHeader title="Intern Onboarding" subtitle="Team progress" icon="rocket-outline" />

          <DashboardHero
            icon="rocket"
            eyebrow="Team completion"
            value={`${stats?.summary.completionPct ?? 0}%`}
            hint={`${stats?.summary.activePlans ?? 0} active plans · ${stats?.summary.totalTasks ?? 0} total tasks`}
            palette={palette}
          />

          <View style={dashboardLayout.kpiRow}>
            <KpiCard
              label="Active plans"
              value={stats?.summary.activePlans ?? 0}
              subtitle="In progress"
              accent={palette.primary}
              tint={palette.primary}
            />
            <KpiCard
              label="Tasks done"
              value={stats?.summary.done ?? 0}
              subtitle="Completed"
              accent="#059669"
              tint="#059669"
            />
            <KpiCard
              label="Overdue"
              value={stats?.summary.overdue ?? 0}
              subtitle="Needs attention"
              accent="#DC2626"
              tint="#DC2626"
            />
            <KpiCard
              label="Completion"
              value={`${stats?.summary.completionPct ?? 0}%`}
              subtitle={`${stats?.summary.totalTasks ?? 0} total tasks`}
              accent={palette.dark}
              tint={palette.dark}
            />
          </View>

          <DashboardSection title="By task status" accentColor={palette.primary}>
            <View style={dashboardLayout.miniRow}>
              {displayCountMap(stats?.byStatus).map(row => {
                const accent = paletteAccent(row.key, ONBOARDING_TASK_COLORS, palette.primary);
                return (
                  <MiniStat
                    key={row.key}
                    label={row.label}
                    value={row.count}
                    accentColor={accent}
                    valueColor={accent}
                  />
                );
              })}
            </View>
          </DashboardSection>

          {trackRows.length > 0 ? (
            <DashboardSection title="By track" accentColor={palette.dark}>
              <View style={dashboardLayout.miniRow}>
                {trackRows.map((row, index) => {
                  const accent = TRACK_COLORS[index % TRACK_COLORS.length];
                  return (
                    <MiniStat
                      key={row.key}
                      label={row.label}
                      value={row.count}
                      accentColor={accent}
                      valueColor={accent}
                    />
                  );
                })}
              </View>
            </DashboardSection>
          ) : null}

          <DashboardSection title="Interns" accentColor="#2563EB">
            {interns.length === 0 ? (
              <Text style={dashboardLayout.inlineEmpty}>No active intern plans.</Text>
            ) : (
              interns.map(intern => (
                <SimpleListRow
                  key={intern.id}
                  title={intern.name}
                  subtitle={intern.designation ?? intern.status}
                  meta={
                    intern.progressPercent != null ? `${intern.progressPercent}% complete` : undefined
                  }
                  onPress={
                    intern.userId != null
                      ? () =>
                          navigation.navigate("InternOnboardingDetail", {
                            userId: intern.userId!,
                            name: intern.name
                          })
                      : undefined
                  }
                />
              ))
            )}
          </DashboardSection>
        </ScreenScrollView>
      </ScreenLayout>
    </ScreenQueryState>
  );
};
