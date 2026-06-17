import React from "react";
import { useQuery } from "@tanstack/react-query";
import { listMyLeaves } from "@api/leaveApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";

export const MyLeavesScreen: React.FC = () => {
  const { data = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ["my-leaves"],
    queryFn: listMyLeaves
  });
  return (
    <EntityListScreen
      title="My Leaves"
      subtitle="Requests and history"
      icon="calendar-outline"
      items={data.map(r => ({
        id: r.id,
        title: r.leaveTypeCode ?? "Leave",
        subtitle: `${r.startDate ?? ""} → ${r.endDate ?? ""}`,
        meta: r.status
      }))}
      isLoading={isLoading}
      isRefetching={isRefetching}
      onRefresh={() => void refetch()}
      onPressItem={() => undefined}
      emptyMessage="Apply for leave on the web or contact HR for mobile apply support."
    />
  );
};
