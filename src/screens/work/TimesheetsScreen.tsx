import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { getMyTimeLogReport } from "@api/tasksApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";

export const TimesheetsScreen: React.FC = () => {
  const { data = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ["timesheets"],
    queryFn: () => getMyTimeLogReport()
  });
  const items = useMemo(
    () =>
      data.map(log => ({
        id: log.id,
        title: log.taskTitle ?? "Time log",
        subtitle: log.notes,
        meta: log.minutes != null ? `${log.minutes} min` : log.loggedAt
      })),
    [data]
  );
  return (
    <EntityListScreen
      title="Timesheets"
      subtitle="Your time logs"
      icon="time-outline"
      items={items}
      isLoading={isLoading}
      isRefetching={isRefetching}
      onRefresh={() => void refetch()}
      onPressItem={() => undefined}
    />
  );
};
