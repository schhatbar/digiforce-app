import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { listTeamReviews } from "@api/reviewsApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";

export const TeamReviewsScreen: React.FC = () => {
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
  return (
    <EntityListScreen
      title="Team Reviews"
      subtitle="Manager view"
      icon="people-circle-outline"
      items={items}
      isLoading={isLoading}
      isRefetching={isRefetching}
      onRefresh={() => void refetch()}
      onPressItem={() => undefined}
    />
  );
};
