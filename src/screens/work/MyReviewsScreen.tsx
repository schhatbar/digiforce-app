import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { listMyReviews } from "@api/reviewsApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";

export const MyReviewsScreen: React.FC = () => {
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
  return (
    <EntityListScreen
      title="My Reviews"
      subtitle="Performance cycles"
      icon="document-outline"
      items={items}
      isLoading={isLoading}
      isRefetching={isRefetching}
      onRefresh={() => void refetch()}
      onPressItem={() => undefined}
    />
  );
};
