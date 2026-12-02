import React, { useEffect, useMemo, useState } from "react";
import { Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { getClientFeedbackDashboard, type ClientFeedbackRow } from "@api/clientFeedbackApi";
import { FilterSelectField } from "@components/ui/FilterSelectField";
import { ListFilterButton } from "@components/ui/ListFilterButton";
import { ListFilterSheet } from "@components/ui/ListFilterSheet";
import { KpiCard } from "@components/dashboard/KpiCard";
import { DashboardSection } from "@components/dashboard/DashboardSection";
import { DashboardHero } from "@components/dashboard/DashboardHero";
import { dashboardLayout } from "@components/dashboard/dashboardLayout";
import { AppButton } from "@components/ui/AppButton";
import { SimpleListRow } from "@components/ui/SimpleListRow";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { FEEDBACK_KPI_COLORS, MODULE_PALETTE } from "@config/dashboardPalette";
import type { RootStackParamList } from "@navigation/routes";
import { theme } from "@theme/theme";

const ACTION_STATUS_OPTIONS = [
  { id: "Pending", label: "Pending" },
  { id: "In Progress", label: "In Progress" },
  { id: "Done", label: "Done" }
];

const PAGE_SIZE = 20;
const palette = MODULE_PALETTE.feedback;

export const ClientFeedbackDashboardScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [actionStatus, setActionStatus] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<ClientFeedbackRow[]>([]);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["client-feedback-dashboard", actionStatus, page],
    queryFn: () =>
      getClientFeedbackDashboard({
        page,
        pageSize: PAGE_SIZE,
        actionStatus: actionStatus ?? undefined
      })
  });

  useEffect(() => {
    setPage(1);
    setItems([]);
  }, [actionStatus]);

  useEffect(() => {
    if (!data?.recentFeedbacks) return;
    setItems(prev =>
      page === 1 ? data.recentFeedbacks : [...prev, ...data.recentFeedbacks]
    );
  }, [data?.recentFeedbacks, page]);

  const kpis = useMemo(
    () => [
      {
        label: "Total feedback",
        value: String(data?.summary.totalFeedbacks ?? 0),
        subtitle: "All records",
        accent: FEEDBACK_KPI_COLORS[0],
        tint: FEEDBACK_KPI_COLORS[0]
      },
      {
        label: "Action required",
        value: String(data?.summary.actionRequiredCount ?? 0),
        subtitle: "Needs attention",
        accent: FEEDBACK_KPI_COLORS[1],
        tint: FEEDBACK_KPI_COLORS[1]
      },
      {
        label: "Pending",
        value: String(data?.summary.pendingActions ?? 0),
        subtitle: "Awaiting action",
        accent: FEEDBACK_KPI_COLORS[2],
        tint: FEEDBACK_KPI_COLORS[2]
      },
      {
        label: "Done",
        value: String(data?.summary.doneActions ?? 0),
        subtitle: "Resolved",
        accent: FEEDBACK_KPI_COLORS[3],
        tint: FEEDBACK_KPI_COLORS[3]
      }
    ],
    [data?.summary]
  );

  const hasMore =
    data != null &&
    data.pagination.page < data.pagination.totalPages &&
    items.length < data.pagination.total;

  const pendingCount = data?.summary.pendingActions ?? 0;

  if (isLoading && items.length === 0) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout>
      <ScreenScrollView contentContainerStyle={dashboardLayout.contentPadded}>
        <ScreenHeader
          title="Client Feedback"
          subtitle="Action dashboard"
          icon="chatbubble-ellipses-outline"
          right={
            <ListFilterButton
              activeCount={actionStatus ? 1 : 0}
              onPress={() => {
                setDraftStatus(actionStatus);
                setFiltersOpen(true);
              }}
            />
          }
        />
        <ListFilterSheet
          visible={filtersOpen}
          title="Filter feedback"
          onClose={() => setFiltersOpen(false)}
          onApply={() => {
            setActionStatus(draftStatus);
            setFiltersOpen(false);
          }}
          onClear={() => setDraftStatus(null)}
        >
          <FilterSelectField
            label="Action status"
            allLabel="All statuses"
            options={ACTION_STATUS_OPTIONS}
            value={draftStatus}
            onChange={setDraftStatus}
          />
        </ListFilterSheet>

        <DashboardHero
          icon="chatbubbles"
          eyebrow="Feedback queue"
          value={data?.summary.totalFeedbacks ?? 0}
          hint={
            pendingCount > 0
              ? `${pendingCount} pending action${pendingCount === 1 ? "" : "s"} need follow-up`
              : "Track client feedback and required actions"
          }
          palette={palette}
        />

        <View style={dashboardLayout.kpiRow}>
          {kpis.map(kpi => (
            <KpiCard
              key={kpi.label}
              label={kpi.label}
              value={kpi.value}
              subtitle={kpi.subtitle}
              accent={kpi.accent}
              tint={kpi.tint}
            />
          ))}
        </View>

        <DashboardSection title="Recent feedback" accentColor={palette.primary}>
          {items.map(row => (
            <SimpleListRow
              key={row.id}
              title={row.clientName ?? "Client"}
              subtitle={row.feedbackText}
              meta={
                row.actionRequired?.status ??
                row.actionRequired?.actionType ??
                (row.isActionRequired ? "Action required" : undefined)
              }
              onPress={
                row.clientId != null
                  ? () => navigation.navigate("ClientDetail", { clientId: row.clientId! })
                  : undefined
              }
            />
          ))}
          {items.length === 0 ? (
            <Text style={dashboardLayout.inlineEmpty}>No feedback matches this filter.</Text>
          ) : null}
          {hasMore ? (
            <AppButton
              label={isFetching ? "Loading..." : "Load more"}
              variant="outline"
              onPress={() => setPage(prev => prev + 1)}
              loading={isFetching}
            />
          ) : null}
        </DashboardSection>
      </ScreenScrollView>
    </ScreenLayout>
  );
};
