import React, { useCallback, useMemo } from "react";
import {
  RefreshControl,
  Text,
  View
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { getRecruitmentDashboardStats } from "@api/jobsApi";
import { DashboardSection, MiniStat } from "@components/dashboard/DashboardSection";
import { DashboardHero } from "@components/dashboard/DashboardHero";
import { DashboardQuickActions } from "@components/dashboard/DashboardQuickActions";
import { dashboardLayout } from "@components/dashboard/dashboardLayout";
import { KpiCard } from "@components/dashboard/KpiCard";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenQueryState } from "@components/ui/ScreenQueryState";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { SimpleListRow } from "@components/ui/SimpleListRow";
import {
  MODULE_PALETTE,
  RECRUITMENT_STATUS_COLORS,
  RECRUITMENT_STATUS_ORDER,
  paletteAccent
} from "@config/dashboardPalette";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import { displayCountMap, formatStatusLabel } from "@utils/displayValue";

type Nav = NativeStackNavigationProp<RootStackParamList>;

const palette = MODULE_PALETTE.recruitment;

export const RecruitmentDashboardScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { canViewCandidates, canViewJobs, canViewApplications, canViewInterviews } = usePermissions();

  const { data, isLoading, isError, isRefetching, refetch, error } = useQuery({
    queryKey: ["recruitment-dashboard"],
    queryFn: getRecruitmentDashboardStats
  });

  const quickActions = useMemo(() => {
    const actions = [];
    if (canViewCandidates) {
      actions.push({
        id: "candidates",
        label: "Candidates",
        icon: "people-outline" as const,
        onPress: () => navigation.navigate("CandidatesList" as never)
      });
    }
    if (canViewJobs) {
      actions.push({
        id: "jobs",
        label: "Jobs",
        icon: "briefcase-outline" as const,
        onPress: () => navigation.navigate("JobsList" as never)
      });
    }
    if (canViewApplications) {
      actions.push({
        id: "applications",
        label: "Applications",
        icon: "document-text-outline" as const,
        onPress: () => navigation.navigate("ApplicationsList" as never)
      });
    }
    if (canViewInterviews) {
      actions.push({
        id: "interviews",
        label: "Interviews",
        icon: "calendar-outline" as const,
        onPress: () => navigation.navigate("InterviewsList" as never)
      });
    }
    return actions;
  }, [canViewCandidates, canViewJobs, canViewApplications, canViewInterviews, navigation]);

  const statusRows = useMemo(() => {
    const byStatus = data?.byStatus ?? {};
    const ordered = RECRUITMENT_STATUS_ORDER.map(key => ({
      key,
      label: formatStatusLabel(key),
      count: byStatus[key] ?? 0
    }));
    const extras = displayCountMap(byStatus).filter(
      row => !RECRUITMENT_STATUS_ORDER.includes(row.key as (typeof RECRUITMENT_STATUS_ORDER)[number])
    );
    return [...ordered, ...extras];
  }, [data?.byStatus]);

  const recentCount = data?.recentCandidates?.length ?? 0;

  const openCandidates = useCallback(() => {
    navigation.navigate("CandidatesList" as never);
  }, [navigation]);

  return (
    <ScreenQueryState
      isLoading={isLoading}
      isError={isError}
      errorMessage={error instanceof Error ? error.message : "Could not load recruitment stats."}
      onRetry={() => void refetch()}
    >
      <ScreenLayout edges={["left", "right"]}>
        <View style={dashboardLayout.container}>
          <ScreenHeader
            title="Recruitment"
            subtitle="Pipeline overview & recent activity"
            icon="bar-chart-outline"
          />

          <ScreenScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={dashboardLayout.content}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={() => void refetch()}
                tintColor={palette.primary}
              />
            }
          >
            <DashboardHero
              icon="people"
              eyebrow="Total pipeline"
              value={data?.total ?? 0}
              hint={
                recentCount > 0
                  ? `${recentCount} recently added candidate${recentCount === 1 ? "" : "s"}`
                  : "Track hiring from first touch to offer"
              }
              palette={palette}
            />

            <View style={dashboardLayout.kpiRowHalf}>
              <KpiCard
                label="All candidates"
                value={data?.total ?? 0}
                subtitle="Entire pipeline"
                accent={palette.primary}
                tint={palette.primary}
                onPress={canViewCandidates ? openCandidates : undefined}
              />
              <KpiCard
                label="Recent adds"
                value={recentCount}
                subtitle="Latest in pipeline"
                accent={palette.dark}
                tint={palette.dark}
              />
            </View>

            <DashboardQuickActions actions={quickActions} palette={palette} />

            <DashboardSection
              title="Pipeline by status"
              description="Where candidates sit in the funnel"
              accentColor={palette.primary}
            >
              <View style={dashboardLayout.miniRow}>
                {statusRows.map(row => {
                  const accent = paletteAccent(row.key, RECRUITMENT_STATUS_COLORS, palette.primary);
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

            <DashboardSection
              title="Recent candidates"
              description="Tap a row to open the profile"
              accentColor={palette.dark}
            >
              {(data?.recentCandidates ?? []).length === 0 ? (
                <Text style={dashboardLayout.inlineEmpty}>
                  No recent candidates yet. New additions will show up here.
                </Text>
              ) : (
                (data?.recentCandidates ?? []).map(candidate => (
                  <SimpleListRow
                    key={candidate.id}
                    title={candidate.name}
                    subtitle={candidate.email ?? candidate.location}
                    status={candidate.status != null ? formatStatusLabel(candidate.status) : undefined}
                    onPress={() => navigation.navigate("CandidateDetail", { candidateId: candidate.id })}
                  />
                ))
              )}
            </DashboardSection>
          </ScreenScrollView>
        </View>
      </ScreenLayout>
    </ScreenQueryState>
  );
};
