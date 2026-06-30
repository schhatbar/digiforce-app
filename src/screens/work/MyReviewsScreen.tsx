import React, { useCallback, useMemo } from "react";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { listMyReviews } from "@api/reviewsApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";
import type { RootStackParamList } from "@navigation/routes";

export const MyReviewsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { data = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ["my-reviews"],
    queryFn: listMyReviews
  });
  const items = useMemo(
    () =>
      data.map(r => ({
        id: r.id,
        title: r.title ?? r.monthKey ?? "Review",
        subtitle: r.status,
        meta: r.monthKey
      })),
    [data]
  );

  const openReview = useCallback(
    (reviewId: string) => {
      navigation.navigate("ReviewDetail", { reviewId });
    },
    [navigation]
  );

  return (
    <EntityListScreen
      title="My Reviews"
      subtitle="Performance cycles"
      icon="document-outline"
      items={items}
      isLoading={isLoading}
      isRefetching={isRefetching}
      onRefresh={() => void refetch()}
      onPressItem={openReview}
    />
  );
};
