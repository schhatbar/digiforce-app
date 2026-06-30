import React from "react";
import { RefreshControl, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import {
  getAnalyticsSummary,
  getLeaveReportsSummary,
  getUserActivitySummary
} from "@api/reportsApi";
import { DashboardSection, MiniStat } from "@components/dashboard/DashboardSection";
import { DashboardHero } from "@components/dashboard/DashboardHero";
import { dashboardLayout } from "@components/dashboard/dashboardLayout";
import { KpiCard } from "@components/dashboard/KpiCard";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenQueryState } from "@components/ui/ScreenQueryState";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { SimpleListRow } from "@components/ui/SimpleListRow";
import { MODULE_PALETTE } from "@config/dashboardPalette";
import { displayCountMap, formatStatusLabel } from "@utils/displayValue";

const FUNNEL_COLORS = ["#7C3AED", "#2563EB", "#0D9488", "#F59E0B", "#059669", "#DC2626"];
const ACTIVITY_COLORS = ["#2563EB", "#7C3AED", "#0D9488", "#F59E0B", "#059669", "#DC2626", "#E11D48"];

export const LeaveReportsScreen: React.FC = () => {
  const year = new Date().getFullYear();
  const palette = MODULE_PALETTE.leave;
  const { data, isLoading, isError, isRefetching, refetch, error } = useQuery({
    queryKey: ["leave-reports", year],
    queryFn: () => getLeaveReportsSummary({ year })
  });

  const totalUnits = (data?.rows ?? []).reduce((sum, row) => sum + (row.totalUnits ?? 0), 0);
  const totalRequests = (data?.rows ?? []).reduce((sum, row) => sum + (row.totalCount ?? 0), 0);
  const employeeCount = data?.rows.length ?? 0;

  return (
    <ScreenQueryState
      isLoading={isLoading}
      isError={isError}
      errorMessage={error instanceof Error ? error.message : "Could not load leave reports."}
      onRetry={() => void refetch()}
      isEmpty={!isLoading && !isError && employeeCount === 0}
      emptyTitle="No leave data"
      emptyMessage={`No approved leave summary for ${year}.`}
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
          <ScreenHeader title="Leave Reports" subtitle={`Summary for ${year}`} icon="reader-outline" />

          <DashboardHero
            icon="calendar"
            eyebrow={`${year} leave summary`}
            value={totalUnits}
            hint={`${totalRequests} requests across ${employeeCount} employee${employeeCount === 1 ? "" : "s"}`}
            palette={palette}
          />

          <View style={dashboardLayout.kpiRow}>
            <KpiCard
              label="Employees"
              value={employeeCount}
              subtitle="With leave taken"
              accent={palette.primary}
              tint={palette.primary}
            />
            <KpiCard
              label="Total units"
              value={totalUnits}
              subtitle="Days / units used"
              accent={palette.dark}
              tint={palette.dark}
            />
            <KpiCard
              label="Requests"
              value={totalRequests}
              subtitle="Approved requests"
              accent="#2563EB"
              tint="#2563EB"
            />
          </View>

          <DashboardSection title="By employee" accentColor={palette.primary}>
            {(data?.rows ?? []).slice(0, 30).map((row, index) => (
              <SimpleListRow
                key={`${row.requesterEmail ?? row.requesterName ?? index}`}
                title={row.requesterName ?? "Employee"}
                subtitle={row.leaveTypeCode}
                meta={`${row.totalUnits ?? 0} units · ${row.totalCount ?? 0} requests`}
              />
            ))}
          </DashboardSection>
        </ScreenScrollView>
      </ScreenLayout>
    </ScreenQueryState>
  );
};

export const AnalyticsSummaryScreen: React.FC = () => {
  const palette = MODULE_PALETTE.analytics;
  const { data, isLoading, isError, isRefetching, refetch, error } = useQuery({
    queryKey: ["analytics"],
    queryFn: getAnalyticsSummary
  });

  const overview = data?.overview;

  return (
    <ScreenQueryState
      isLoading={isLoading}
      isError={isError}
      errorMessage={error instanceof Error ? error.message : "Could not load analytics."}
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
          <ScreenHeader title="Analytics" subtitle="Recruitment overview" icon="analytics-outline" />

          <DashboardHero
            icon="analytics"
            eyebrow="Applications"
            value={overview?.totalApplications ?? 0}
            hint={`${overview?.hired ?? 0} hired · ${overview?.inProgress ?? 0} in progress · ${overview?.activeJobs ?? 0} active jobs`}
            palette={palette}
          />

          <View style={dashboardLayout.kpiRow}>
            <KpiCard
              label="Applications"
              value={overview?.totalApplications ?? 0}
              subtitle="Total received"
              accent={palette.primary}
              tint={palette.primary}
            />
            <KpiCard
              label="Hired"
              value={overview?.hired ?? 0}
              subtitle="Successful hires"
              accent="#059669"
              tint="#059669"
            />
            <KpiCard
              label="In progress"
              value={overview?.inProgress ?? 0}
              subtitle="Active pipeline"
              accent="#2563EB"
              tint="#2563EB"
            />
            <KpiCard
              label="Active jobs"
              value={overview?.activeJobs ?? 0}
              subtitle="Open postings"
              accent={palette.dark}
              tint={palette.dark}
            />
          </View>

          <DashboardSection title="Application funnel" accentColor={palette.primary}>
            <View style={dashboardLayout.miniRow}>
              {(data?.funnel ?? []).map((row, index) => {
                const accent = FUNNEL_COLORS[index % FUNNEL_COLORS.length];
                return (
                  <MiniStat
                    key={row.status}
                    label={formatStatusLabel(row.status)}
                    value={row.count ?? 0}
                    accentColor={accent}
                    valueColor={accent}
                  />
                );
              })}
            </View>
          </DashboardSection>

          <DashboardSection title="Top jobs" accentColor={palette.dark}>
            {(data?.topJobs ?? []).map((row, index) => (
              <SimpleListRow
                key={`${row.jobTitle ?? index}`}
                title={row.jobTitle ?? "Job"}
                meta={`${row.count ?? 0} applications`}
              />
            ))}
          </DashboardSection>
        </ScreenScrollView>
      </ScreenLayout>
    </ScreenQueryState>
  );
};

export const UserActivitySummaryScreen: React.FC = () => {
  const palette = MODULE_PALETTE.activity;
  const { data, isLoading, isError, isRefetching, refetch, error } = useQuery({
    queryKey: ["user-activity"],
    queryFn: () => getUserActivitySummary()
  });

  const totalEvents = Object.values(data?.countsByType ?? {}).reduce((a, b) => a + b, 0);
  const dayCount = data?.byDay?.length ?? 0;

  return (
    <ScreenQueryState
      isLoading={isLoading}
      isError={isError}
      errorMessage={error instanceof Error ? error.message : "Could not load user activity."}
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
          <ScreenHeader title="User Activity" subtitle="Last 7 days" icon="pulse-outline" />

          <DashboardHero
            icon="pulse"
            eyebrow="Total events"
            value={totalEvents}
            hint={dayCount > 0 ? `Activity across ${dayCount} day${dayCount === 1 ? "" : "s"}` : "No activity in range"}
            palette={palette}
          />

          <View style={dashboardLayout.kpiRowHalf}>
            <KpiCard
              label="Total events"
              value={totalEvents}
              subtitle="Last 7 days"
              accent={palette.primary}
              tint={palette.primary}
            />
            <KpiCard
              label="Event types"
              value={Object.keys(data?.countsByType ?? {}).length}
              subtitle="Unique categories"
              accent={palette.dark}
              tint={palette.dark}
            />
          </View>

          <DashboardSection title="By event type" accentColor={palette.primary}>
            <View style={dashboardLayout.miniRow}>
              {displayCountMap(data?.countsByType).map((row, index) => {
                const accent = ACTIVITY_COLORS[index % ACTIVITY_COLORS.length];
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

          <DashboardSection title="Daily activity" accentColor={palette.dark}>
            {(data?.byDay ?? []).map(day => (
              <SimpleListRow
                key={day._id ?? String(day.count)}
                title={day._id ?? "Day"}
                meta={`${day.count ?? 0} events`}
              />
            ))}
            {(data?.byDay ?? []).length === 0 ? (
              <Text style={dashboardLayout.inlineEmpty}>No activity in range.</Text>
            ) : null}
          </DashboardSection>
        </ScreenScrollView>
      </ScreenLayout>
    </ScreenQueryState>
  );
};
