import React from "react";
import { ScrollView, StyleSheet } from "react-native";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { listPortfolioMetaAds, listPortfolioSnapshots, listPortfolios } from "@api/marketingApi";
import { DashboardSection } from "@components/dashboard/DashboardSection";
import { SimpleListRow } from "@components/ui/SimpleListRow";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import type { RootStackParamList } from "@navigation/routes";
import { theme } from "@theme/theme";

export const PortfolioDetailScreen: React.FC = () => {
  const { portfolioId } = useRoute<RouteProp<RootStackParamList, "PortfolioDetail">>().params;
  const { data: portfolios = [] } = useQuery({
    queryKey: ["marketing-portfolios"],
    queryFn: () => listPortfolios()
  });
  const portfolio = portfolios.find(p => p.id === portfolioId);
  const { data: snapshots = [], isLoading: snapshotsLoading } = useQuery({
    queryKey: ["portfolio-snapshots", portfolioId],
    queryFn: () => listPortfolioSnapshots(portfolioId, { limit: 10 })
  });
  const { data: ads = [] } = useQuery({
    queryKey: ["portfolio-ads", portfolioId],
    queryFn: () => listPortfolioMetaAds(portfolioId, { limit: 20 })
  });

  if (snapshotsLoading) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader
          title={portfolio?.clientName ?? "Portfolio"}
          subtitle={`${portfolio?.platform ?? ""} · read-only`}
        />
        <DashboardSection title="Snapshots">
          {snapshots.map(s => (
            <SimpleListRow
              key={s.id}
              title={s.capturedAt ?? "Snapshot"}
              subtitle={`Spend ${s.spend ?? 0} · Impressions ${s.impressions ?? 0}`}
              meta={s.ctr != null ? `CTR ${(s.ctr * 100).toFixed(2)}%` : undefined}
            />
          ))}
        </DashboardSection>
        <DashboardSection title="Meta ads">
          {ads.map(ad => (
            <SimpleListRow
              key={ad.id}
              title={ad.name ?? "Ad"}
              subtitle={ad.status}
              meta={`Spend ${ad.spend ?? 0}`}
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
  }
});
