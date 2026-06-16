import React, { useCallback } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { EmptyState } from "@components/ui/EmptyState";
import { KpiCard } from "@components/dashboard/KpiCard";
import { DashboardSection, MiniStat } from "@components/dashboard/DashboardSection";
import { getPortalOverviewStats } from "@api/portalOverviewApi";
import { STAGE_LABELS, SPANCO_STAGES } from "@config/salesSpanco";
import { usePermissions } from "@hooks/usePermissions";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import type { RootStackParamList } from "@navigation/AppNavigator";
import { theme } from "@theme/theme";

export const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { canViewPortalOverview, canViewLeads } = usePermissions();
  const { tabBarHeight } = useLayoutInsets();

  const { data, isLoading, isRefetching, refetch, error } = useQuery({
    queryKey: ["portal-overview", "stats"],
    queryFn: getPortalOverviewStats,
    enabled: canViewPortalOverview
  });

  const goToLeads = useCallback(() => {
    if (canViewLeads) {
      navigation.navigate("SalesLeadsList");
    }
  }, [canViewLeads, navigation]);

  if (!canViewPortalOverview) {
    return (
      <ScreenLayout variant="content">
        <EmptyState
          title="No access"
          message="Portal overview is available to admin roles with portalOverview.view."
        />
      </ScreenLayout>
    );
  }

  if (isLoading && !data) {
    return (
      <ScreenLayout variant="content">
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  if (error) {
    return (
      <ScreenLayout variant="content">
        <EmptyState
          title="Could not load dashboard"
          message={error instanceof Error ? error.message : "Try again later."}
        />
      </ScreenLayout>
    );
  }

  const sections = data?.sections ?? {};
  const sales = sections.sales;
  const hasAnySection = Object.keys(sections).length > 0;

  return (
    <ScreenLayout variant="content">
      <View style={styles.container}>
        <ScreenHeader
        title="Dashboard"
        subtitle="Portal overview — modules you can access"
        icon="grid-outline"
      />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + 16 }]}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={theme.colors.primary}
          />
        }
      >
        {!hasAnySection ? (
          <EmptyState
            title="No overview data"
            message="Your role has portal access but no module stats are visible yet."
          />
        ) : null}

        {sales ? (
          <>
            <Text style={styles.sectionLabel}>Sales pipeline</Text>
            <View style={styles.kpiRow}>
              <KpiCard
                label="Open leads"
                value={sales.open}
                accent={theme.colors.primary}
                onPress={canViewLeads ? goToLeads : undefined}
              />
              <KpiCard label="All leads" value={sales.total} onPress={canViewLeads ? goToLeads : undefined} />
            </View>

            <DashboardSection title="Sales (SPANCO)" description="Open leads by stage">
              <View style={styles.miniRow}>
                {SPANCO_STAGES.map(stage => (
                  <MiniStat
                    key={stage}
                    label={STAGE_LABELS[stage]}
                    value={sales.byStage?.[stage] ?? 0}
                  />
                ))}
              </View>
              {canViewLeads ? (
                <Text style={styles.linkHint} onPress={goToLeads}>
                  View all leads →
                </Text>
              ) : null}
            </DashboardSection>
          </>
        ) : null}

        {sections.recruitment ? (
          <DashboardSection title="Recruitment" description="Candidate pipeline">
            <View style={styles.kpiRow}>
              <KpiCard label="Candidates" value={sections.recruitment.total} />
            </View>
            <View style={styles.miniRow}>
              {Object.entries(sections.recruitment.byStatus ?? {}).map(([status, count]) => (
                <MiniStat key={status} label={status} value={count} />
              ))}
            </View>
          </DashboardSection>
        ) : null}

        {sections.applications ? (
          <DashboardSection title="Applications">
            <View style={styles.kpiRow}>
              <KpiCard label="Total" value={sections.applications.total} />
            </View>
            <View style={styles.miniRow}>
              {Object.entries(sections.applications.byStatus ?? {}).map(([status, count]) => (
                <MiniStat key={status} label={status} value={count} />
              ))}
            </View>
          </DashboardSection>
        ) : null}

        {sections.jobs ? (
          <DashboardSection title="Jobs">
            <View style={styles.miniRow}>
              <MiniStat label="Total jobs" value={sections.jobs.total} />
              <MiniStat label="Published" value={sections.jobs.published} />
            </View>
          </DashboardSection>
        ) : null}

        {sections.employees ? (
          <DashboardSection title="Employees">
            <View style={styles.miniRow}>
              <MiniStat label="Total" value={sections.employees.total} />
              <MiniStat label="Active" value={sections.employees.active} />
            </View>
          </DashboardSection>
        ) : null}
      </ScrollView>
      </View>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  content: {
    padding: theme.spacing(3)
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: theme.spacing(2)
  },
  kpiRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(3)
  },
  miniRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing(2)
  },
  linkHint: {
    marginTop: theme.spacing(2),
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.primary
  }
});
