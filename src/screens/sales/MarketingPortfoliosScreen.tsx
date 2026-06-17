import React, { useMemo } from "react";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { listPortfolios } from "@api/marketingApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";
import type { RootStackParamList } from "@navigation/routes";

export const MarketingPortfoliosScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { data = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ["marketing-portfolios"],
    queryFn: () => listPortfolios({ limit: 50 })
  });
  const items = useMemo(
    () =>
      data.map(p => ({
        id: p.id,
        title: p.clientName ?? "Portfolio",
        subtitle: p.platform,
        meta: p.lastSyncedAt != null ? `Synced ${p.lastSyncedAt}` : "Not synced"
      })),
    [data]
  );
  return (
    <EntityListScreen
      title="Marketing"
      subtitle="Read-only ad portfolios"
      icon="megaphone-outline"
      items={items}
      isLoading={isLoading}
      isRefetching={isRefetching}
      onRefresh={() => void refetch()}
      onPressItem={id => navigation.navigate("PortfolioDetail", { portfolioId: id })}
      emptyTitle="No portfolios"
      emptyMessage="Link portfolios on the web admin to see them here."
    />
  );
};
