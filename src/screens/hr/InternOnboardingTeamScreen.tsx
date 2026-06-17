import React from "react";
import { ScrollView, StyleSheet } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { getOnboardingTeamStats, listOnboardingInterns } from "@api/onboardingApi";
import { DashboardSection } from "@components/dashboard/DashboardSection";
import { KpiCard } from "@components/dashboard/KpiCard";
import { SimpleListRow } from "@components/ui/SimpleListRow";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { theme } from "@theme/theme";

export const InternOnboardingTeamScreen: React.FC = () => {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["onboarding-team-stats"],
    queryFn: getOnboardingTeamStats
  });
  const { data: interns = [], isLoading: internsLoading } = useQuery({
    queryKey: ["onboarding-interns"],
    queryFn: listOnboardingInterns
  });
  if (statsLoading || internsLoading) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }
  return (
    <ScreenLayout>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader title="Intern Onboarding" subtitle="Team progress" icon="rocket-outline" />
        <DashboardSection title="Stats">
          {Object.entries(stats ?? {}).map(([key, value]) => (
            <KpiCard key={key} label={key} value={String(value)} />
          ))}
        </DashboardSection>
        <DashboardSection title="Interns">
          {interns.map(intern => (
            <SimpleListRow
              key={intern.id}
              title={intern.name}
              subtitle={intern.status}
              meta={
                intern.progressPercent != null ? `${intern.progressPercent}%` : undefined
              }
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
