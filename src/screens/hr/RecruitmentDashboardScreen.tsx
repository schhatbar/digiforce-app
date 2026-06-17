import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { getRecruitmentDashboardStats } from "@api/jobsApi";
import { KpiCard } from "@components/dashboard/KpiCard";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { theme } from "@theme/theme";

export const RecruitmentDashboardScreen: React.FC = () => {
  const { data, isLoading } = useQuery({
    queryKey: ["recruitment-dashboard"],
    queryFn: getRecruitmentDashboardStats
  });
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
        <ScreenHeader title="Recruitment" subtitle="Pipeline KPIs" icon="bar-chart-outline" />
        <View style={styles.kpiRow}>
          {entries.length === 0 ? (
            <Text style={styles.empty}>No stats available.</Text>
          ) : (
            entries.map(([key, value]) => (
              <KpiCard key={key} label={key} value={String(value)} />
            ))
          )}
        </View>
      </ScrollView>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  content: { padding: theme.spacing(3) },
  kpiRow: { flexDirection: "row", flexWrap: "wrap", gap: theme.spacing(2) },
  empty: { color: theme.colors.textSecondary }
});
