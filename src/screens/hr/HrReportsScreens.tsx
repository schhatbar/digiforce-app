import React from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { useQuery } from "@tanstack/react-query";
import {
  getAnalyticsSummary,
  getLeaveReportsSummary,
  getUserActivitySummary
} from "@api/reportsApi";
import { KpiCard } from "@components/dashboard/KpiCard";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { theme } from "@theme/theme";

function SummaryScreen({
  title,
  queryKey,
  fetcher
}: {
  title: string;
  queryKey: string;
  fetcher: () => Promise<Record<string, unknown>>;
}) {
  const { data, isLoading } = useQuery({ queryKey: [queryKey], queryFn: fetcher });
  if (isLoading) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }
  const entries = Object.entries(data ?? {});
  return (
    <ScreenLayout>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader title={title} subtitle="Read-only summary" />
        {entries.length === 0 ? (
          <Text style={styles.empty}>No data available.</Text>
        ) : (
          entries.map(([key, value]) => (
            <KpiCard
              key={key}
              label={key}
              value={typeof value === "object" ? JSON.stringify(value) : String(value)}
            />
          ))
        )}
      </ScrollView>
    </ScreenLayout>
  );
}

export const LeaveReportsScreen: React.FC = () => (
  <SummaryScreen title="Leave Reports" queryKey="leave-reports" fetcher={getLeaveReportsSummary} />
);

export const AnalyticsSummaryScreen: React.FC = () => (
  <SummaryScreen title="Analytics" queryKey="analytics" fetcher={getAnalyticsSummary} />
);

export const UserActivitySummaryScreen: React.FC = () => (
  <SummaryScreen title="User Activity" queryKey="user-activity" fetcher={getUserActivitySummary} />
);

const styles = StyleSheet.create({
  content: { padding: theme.spacing(3), gap: theme.spacing(2) },
  empty: { color: theme.colors.textSecondary }
});
