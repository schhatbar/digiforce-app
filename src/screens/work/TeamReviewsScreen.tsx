import React, { useCallback, useMemo } from "react";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { listTeamReviews } from "@api/reviewsApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";
import type { RootStackParamList } from "@navigation/routes";

export const TeamReviewsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { data = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ["team-reviews"],
    queryFn: () => listTeamReviews()
  });
  const items = useMemo(
    () =>
      data.map(r => ({
        id: r.id,
        title: r.employeeName ?? r.title ?? "Review",
        subtitle: r.status,
        meta: r.monthKey
      })),
    [data]
  );

  const openReview = useCallback(
    (reviewId: string) => {
      navigation.navigate("ReviewDetail", { reviewId, team: true });
    },
    [navigation]
  );

  return (
    <EntityListScreen
      title="Team Reviews"
      subtitle="Manager view"
      icon="people-circle-outline"
      items={items}
      isLoading={isLoading}
      isRefetching={isRefetching}
      onRefresh={() => void refetch()}
      onPressItem={openReview}
    />
  );
};
