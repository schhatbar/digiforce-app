import React from "react";
import { RefreshControl, StyleSheet } from "react-native";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { getApiErrorMessage } from "@api/client";
import { listPortfolioMetaAds, listPortfolioSnapshots } from "@api/marketingApi";
import { DashboardSection } from "@components/dashboard/DashboardSection";
import { SimpleListRow } from "@components/ui/SimpleListRow";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenQueryState } from "@components/ui/ScreenQueryState";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import type { RootStackParamList } from "@navigation/routes";
import { theme } from "@theme/theme";

export const PortfolioDetailScreen: React.FC = () => {
  const { portfolioId, clientName, platform } =
    useRoute<RouteProp<RootStackParamList, "PortfolioDetail">>().params;

  const {
    data: snapshots = [],
    isLoading: snapshotsLoading,
    isError: snapshotsError,
    error: snapshotsErr,
    refetch: refetchSnapshots,
    isRefetching
  } = useQuery({
    queryKey: ["portfolio-snapshots", portfolioId],
    queryFn: () => listPortfolioSnapshots(portfolioId, { limit: 10 })
  });

  const {
    data: ads = [],
    isError: adsError,
    error: adsErr,
    refetch: refetchAds
  } = useQuery({
    queryKey: ["portfolio-ads", portfolioId],
    queryFn: () => listPortfolioMetaAds(portfolioId, { limit: 20 })
  });

  const isError = snapshotsError || adsError;
  const errorMessage = getApiErrorMessage(
    snapshotsErr ?? adsErr,
    "Could not load portfolio details."
  );

  const onRefresh = () => {
    void refetchSnapshots();
    void refetchAds();
  };

  return (
    <ScreenQueryState
      isLoading={snapshotsLoading}
      isError={isError && snapshots.length === 0 && ads.length === 0}
      errorMessage={errorMessage}
      onRetry={onRefresh}
    >
      <ScreenLayout>
        <ScreenScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={onRefresh} />
          }
        >
          <ScreenHeader
            title={clientName ?? "Portfolio"}
            subtitle={`${platform ?? "meta"} · read-only`}
          />
          <DashboardSection title="Snapshots">
            {snapshots.length === 0 ? (
              <SimpleListRow title="No snapshots yet" subtitle="Sync from web admin" />
            ) : (
              snapshots.map(s => (
                <SimpleListRow
                  key={s.id}
                  title={s.capturedAt ?? "Snapshot"}
                  subtitle={`Spend ${s.spend ?? 0} · Impressions ${s.impressions ?? 0}`}
                  meta={s.ctr != null ? `CTR ${(s.ctr * 100).toFixed(2)}%` : undefined}
                />
              ))
            )}
          </DashboardSection>
          <DashboardSection title="Meta ads">
            {ads.length === 0 ? (
              <SimpleListRow title="No ads loaded" subtitle="Check portfolio sync status" />
            ) : (
              ads.map(ad => (
                <SimpleListRow
                  key={ad.id}
                  title={ad.name ?? "Ad"}
                  subtitle={ad.status}
                  status={ad.status}
                  meta={`Spend ${ad.spend ?? 0}`}
                />
              ))
            )}
          </DashboardSection>
        </ScreenScrollView>
      </ScreenLayout>
    </ScreenQueryState>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing(3)
  }
});
