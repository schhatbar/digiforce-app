import React, { useCallback, useMemo } from "react";
import {
  RefreshControl,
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
import { DashboardHero } from "@components/dashboard/DashboardHero";
import { dashboardLayout } from "@components/dashboard/dashboardLayout";
import { getPortalOverviewStats } from "@api/portalOverviewApi";
import {
  EMPLOYEE_STAT_COLORS,
  JOB_STAT_COLORS,
  MODULE_PALETTE,
  RECRUITMENT_STATUS_COLORS,
  SPANCO_STAGE_COLORS,
  paletteAccent
} from "@config/dashboardPalette";
import { STAGE_LABELS, SPANCO_STAGES } from "@config/salesSpanco";
import { usePermissions } from "@hooks/usePermissions";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import type { RootStackParamList } from "@navigation/routes";
import { formatStatusLabel } from "@utils/displayValue";
import { theme } from "@theme/theme";

export const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { canViewPortalOverview, canViewLeads } = usePermissions();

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

  const sections = data?.sections ?? {};
  const sales = sections.sales;
  const hasAnySection = Object.keys(sections).length > 0;

  const heroHint = useMemo(() => {
    const parts: string[] = [];
    if (sales != null) parts.push(`${sales.open ?? 0} open leads`);
    if (sections.recruitment != null) parts.push(`${sections.recruitment.total ?? 0} candidates`);
    if (sections.applications != null) parts.push(`${sections.applications.total ?? 0} applications`);
    return parts.length > 0 ? parts.join(" · ") : "Modules you can access";
  }, [sales, sections.recruitment, sections.applications]);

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

  return (
    <ScreenLayout variant="content">
      <View style={dashboardLayout.container}>
        <ScreenHeader
          title="Dashboard"
          subtitle="Portal overview — modules you can access"
          icon="grid-outline"
        />
        <ScreenScrollView
          contentContainerStyle={dashboardLayout.contentPadded}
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

          {hasAnySection ? (
            <DashboardHero
              icon="grid"
              eyebrow="Active modules"
              value={Object.keys(sections).length}
              hint={heroHint}
              palette={MODULE_PALETTE.portal}
            />
          ) : null}

          {sales ? (
            <>
              <Text style={[dashboardLayout.sectionLabel, { color: MODULE_PALETTE.sales.primary }]}>
                Sales pipeline
              </Text>
              <View style={dashboardLayout.kpiRowHalf}>
                <KpiCard
                  label="Open leads"
                  value={sales.open}
                  subtitle="In SPANCO funnel"
                  accent={MODULE_PALETTE.sales.primary}
                  tint={MODULE_PALETTE.sales.primary}
                  onPress={canViewLeads ? goToLeads : undefined}
                />
                <KpiCard
                  label="All leads"
                  value={sales.total}
                  subtitle="Total in CRM"
                  accent={MODULE_PALETTE.sales.dark}
                  tint={MODULE_PALETTE.sales.dark}
                  onPress={canViewLeads ? goToLeads : undefined}
                />
              </View>

              <DashboardSection
                title="Sales (SPANCO)"
                description="Open leads by stage"
                accentColor={MODULE_PALETTE.sales.primary}
              >
                <View style={dashboardLayout.miniRow}>
                  {SPANCO_STAGES.map(stage => {
                    const accent = SPANCO_STAGE_COLORS[stage];
                    return (
                      <MiniStat
                        key={stage}
                        label={STAGE_LABELS[stage]}
                        value={sales.byStage?.[stage] ?? 0}
                        accentColor={accent}
                        valueColor={accent}
                      />
                    );
                  })}
                </View>
                {canViewLeads ? (
                  <Text
                    style={[dashboardLayout.linkHint, { color: MODULE_PALETTE.sales.primary }]}
                    onPress={goToLeads}
                  >
                    View all leads →
                  </Text>
                ) : null}
              </DashboardSection>
            </>
          ) : null}

          {sections.recruitment ? (
            <DashboardSection
              title="Recruitment"
              description="Candidate pipeline"
              accentColor={MODULE_PALETTE.recruitment.primary}
            >
              <View style={dashboardLayout.kpiRowHalf}>
                <KpiCard
                  label="Candidates"
                  value={sections.recruitment.total}
                  subtitle="Total in pipeline"
                  accent={MODULE_PALETTE.recruitment.primary}
                  tint={MODULE_PALETTE.recruitment.primary}
                />
              </View>
              <View style={dashboardLayout.miniRow}>
                {Object.entries(sections.recruitment.byStatus ?? {}).map(([status, count]) => {
                  const accent = paletteAccent(
                    status,
                    RECRUITMENT_STATUS_COLORS,
                    MODULE_PALETTE.recruitment.primary
                  );
                  return (
                    <MiniStat
                      key={status}
                      label={formatStatusLabel(status)}
                      value={count}
                      accentColor={accent}
                      valueColor={accent}
                    />
                  );
                })}
              </View>
            </DashboardSection>
          ) : null}

          {sections.applications ? (
            <DashboardSection
              title="Applications"
              description="Application status breakdown"
              accentColor={MODULE_PALETTE.applications.primary}
            >
              <View style={dashboardLayout.kpiRowHalf}>
                <KpiCard
                  label="Total"
                  value={sections.applications.total}
                  subtitle="All applications"
                  accent={MODULE_PALETTE.applications.primary}
                  tint={MODULE_PALETTE.applications.primary}
                />
              </View>
              <View style={dashboardLayout.miniRow}>
                {Object.entries(sections.applications.byStatus ?? {}).map(([status, count], index) => {
                  const accents = ["#7C3AED", "#2563EB", "#0D9488", "#F59E0B", "#059669", "#DC2626"];
                  const accent = accents[index % accents.length];
                  return (
                    <MiniStat
                      key={status}
                      label={formatStatusLabel(status)}
                      value={count}
                      accentColor={accent}
                      valueColor={accent}
                    />
                  );
                })}
              </View>
            </DashboardSection>
          ) : null}

          {sections.jobs ? (
            <DashboardSection title="Jobs" accentColor={MODULE_PALETTE.jobs.primary}>
              <View style={dashboardLayout.miniRow}>
                <MiniStat
                  label="Total jobs"
                  value={sections.jobs.total}
                  accentColor={JOB_STAT_COLORS.total}
                  valueColor={JOB_STAT_COLORS.total}
                />
                <MiniStat
                  label="Published"
                  value={sections.jobs.published}
                  accentColor={JOB_STAT_COLORS.published}
                  valueColor={JOB_STAT_COLORS.published}
                />
              </View>
            </DashboardSection>
          ) : null}

          {sections.employees ? (
            <DashboardSection title="Employees" accentColor={MODULE_PALETTE.employees.primary}>
              <View style={dashboardLayout.miniRow}>
                <MiniStat
                  label="Total"
                  value={sections.employees.total}
                  accentColor={EMPLOYEE_STAT_COLORS.total}
                  valueColor={EMPLOYEE_STAT_COLORS.total}
                />
                <MiniStat
                  label="Active"
                  value={sections.employees.active}
                  accentColor={EMPLOYEE_STAT_COLORS.active}
                  valueColor={EMPLOYEE_STAT_COLORS.active}
                />
              </View>
            </DashboardSection>
          ) : null}
        </ScreenScrollView>
      </View>
    </ScreenLayout>
  );
};
