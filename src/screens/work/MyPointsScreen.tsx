import React from "react";
import { RefreshControl, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { getApiErrorMessage } from "@api/client";
import { getMyPointsSummary, listMineLedger } from "@api/pointsApi";
import { KpiCard } from "@components/dashboard/KpiCard";
import { DashboardSection } from "@components/dashboard/DashboardSection";
import { DashboardHero } from "@components/dashboard/DashboardHero";
import { dashboardLayout } from "@components/dashboard/dashboardLayout";
import { SimpleListRow } from "@components/ui/SimpleListRow";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenQueryState } from "@components/ui/ScreenQueryState";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { MODULE_PALETTE } from "@config/dashboardPalette";

const palette = MODULE_PALETTE.points;

export const MyPointsScreen: React.FC = () => {
  const {
    data,
    isLoading,
    isRefetching,
    isError,
    error,
    refetch
  } = useQuery({
    queryKey: ["my-points"],
    queryFn: getMyPointsSummary
  });

  const {
    data: ledger,
    isError: ledgerError,
    error: ledgerErr,
    refetch: refetchLedger
  } = useQuery({
    queryKey: ["my-points-ledger"],
    queryFn: () => listMineLedger({ limit: 30 })
  });

  const onRefresh = () => {
    void refetch();
    void refetchLedger();
  };

  const monthCount = data?.byMonth?.length ?? 0;
  const ledgerCount = ledger?.items?.length ?? 0;

  return (
    <ScreenQueryState
      isLoading={isLoading}
      isError={isError || ledgerError}
      errorMessage={getApiErrorMessage(error ?? ledgerErr, "Could not load points.")}
      onRetry={onRefresh}
    >
      <ScreenLayout>
        <ScreenScrollView
          contentContainerStyle={dashboardLayout.contentPadded}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={onRefresh} tintColor={palette.primary} />
          }
        >
          <ScreenHeader title="My Points" subtitle="Rewards ledger" icon="trophy-outline" />

          <DashboardHero
            icon="trophy"
            eyebrow="Your balance"
            value={data?.total ?? 0}
            hint={
              monthCount > 0
                ? `${monthCount} month${monthCount === 1 ? "" : "s"} tracked · ${ledgerCount} recent entries`
                : "Earn and track reward points"
            }
            palette={palette}
          />

          <View style={dashboardLayout.kpiRowHalf}>
            <KpiCard
              label="Total points"
              value={String(data?.total ?? 0)}
              subtitle="Lifetime balance"
              accent={palette.primary}
              tint={palette.primary}
            />
            <KpiCard
              label="This month"
              value={String(data?.byMonth?.[0]?.total ?? 0)}
              subtitle={data?.byMonth?.[0]?.monthKey ?? "No activity yet"}
              accent={palette.dark}
              tint={palette.dark}
            />
          </View>

          <DashboardSection title="By month" accentColor={palette.primary}>
            {(data?.byMonth ?? []).length === 0 ? (
              <SimpleListRow title="No monthly breakdown yet" />
            ) : (
              (data?.byMonth ?? []).map(row => (
                <SimpleListRow
                  key={row.monthKey}
                  title={row.monthKey}
                  meta={`${row.total} pts · ${row.count} entries`}
                />
              ))
            )}
          </DashboardSection>

          <DashboardSection title="Recent ledger" accentColor={palette.dark}>
            {(ledger?.items ?? []).length === 0 ? (
              <SimpleListRow title="No ledger entries yet" />
            ) : (
              (ledger?.items ?? []).map(row => (
                <SimpleListRow
                  key={row.id}
                  title={row.eventType ?? "Points"}
                  subtitle={row.createdAt}
                  meta={
                    row.pointsDelta != null
                      ? `${row.pointsDelta > 0 ? "+" : ""}${row.pointsDelta}`
                      : undefined
                  }
                />
              ))
            )}
          </DashboardSection>
        </ScreenScrollView>
      </ScreenLayout>
    </ScreenQueryState>
  );
};
