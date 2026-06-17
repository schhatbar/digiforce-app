import React, { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { getClientFeedbackDashboard } from "@api/clientFeedbackApi";
import { KpiCard } from "@components/dashboard/KpiCard";
import { DashboardSection } from "@components/dashboard/DashboardSection";
import { SimpleListRow } from "@components/ui/SimpleListRow";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import type { RootStackParamList } from "@navigation/routes";
import { theme } from "@theme/theme";

export const ClientFeedbackDashboardScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { data, isLoading } = useQuery({
    queryKey: ["client-feedback-dashboard"],
    queryFn: () => getClientFeedbackDashboard({ pageSize: 20 })
  });

  const kpis = useMemo(
    () => [
      { label: "Total feedback", value: String(data?.summary.totalFeedbacks ?? 0) },
      { label: "Action required", value: String(data?.summary.actionRequiredCount ?? 0) },
      { label: "Pending", value: String(data?.summary.pendingActions ?? 0) },
      { label: "Done", value: String(data?.summary.doneActions ?? 0) }
    ],
    [data?.summary]
  );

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
        <ScreenHeader title="Client Feedback" subtitle="Action dashboard" icon="chatbubble-ellipses-outline" />
        <View style={styles.kpiRow}>
          {kpis.map(kpi => (
            <KpiCard key={kpi.label} label={kpi.label} value={kpi.value} />
          ))}
        </View>
        <DashboardSection title="Recent feedback">
          {(data?.recentFeedbacks ?? []).map(row => (
            <SimpleListRow
              key={row.id}
              title={row.clientName ?? "Client"}
              subtitle={row.feedbackText}
              meta={row.actionRequired ?? (row.isActionRequired ? "Action required" : undefined)}
              onPress={
                row.clientId != null
                  ? () => navigation.navigate("ClientDetail", { clientId: row.clientId! })
                  : undefined
              }
            />
          ))}
        </DashboardSection>
      </ScrollView>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing(3)
  },
  kpiRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(3)
  }
});
