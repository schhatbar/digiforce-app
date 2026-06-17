import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { listTasks } from "@api/tasksApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";

export const TasksListScreen: React.FC = () => {
  const { data = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ["tasks"],
    queryFn: () => listTasks()
  });
  const items = useMemo(
    () =>
      data.map(t => ({
        id: t.id,
        title: t.title,
        subtitle: t.priority,
        meta: t.dueDate ?? t.status
      })),
    [data]
  );
  return (
    <EntityListScreen
      title="Tasks"
      subtitle="Assigned work"
      icon="clipboard-outline"
      items={items}
      isLoading={isLoading}
      isRefetching={isRefetching}
      onRefresh={() => void refetch()}
      onPressItem={() => undefined}
    />
  );
};
