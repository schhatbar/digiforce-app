import React from "react";
import { ScrollView, StyleSheet } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { getMyPointsSummary } from "@api/pointsApi";
import { KpiCard } from "@components/dashboard/KpiCard";
import { DashboardSection } from "@components/dashboard/DashboardSection";
import { SimpleListRow } from "@components/ui/SimpleListRow";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { theme } from "@theme/theme";

export const MyPointsScreen: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ["my-points"],
    queryFn: getMyPointsSummary
  });
  if (isLoading) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }
  return (
    <ScreenLayout>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader title="My Points" subtitle="Rewards ledger" icon="trophy-outline" />
        <KpiCard label="Total points" value={String(data?.total ?? 0)} />
        <DashboardSection title="By month">
          {(data?.byMonth ?? []).map(row => (
            <SimpleListRow
              key={row.monthKey}
              title={row.monthKey}
              meta={`${row.total} pts · ${row.count} entries`}
            />
          ))}
        </DashboardSection>
      </ScrollView>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  content: { padding: theme.spacing(3) }
});
