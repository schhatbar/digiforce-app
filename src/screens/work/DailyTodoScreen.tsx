import React, { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { listDailyTodos, updateTodoStatus } from "@api/todosApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";

export const DailyTodoScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const { data = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ["daily-todos"],
    queryFn: () => listDailyTodos()
  });
  const mutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => updateTodoStatus(id, status),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["daily-todos"] })
  });
  const onPressItem = useCallback(
    (id: string) => {
      const todo = data.find(t => t.id === id);
      const next = todo?.status === "completed" ? "pending" : "completed";
      mutation.mutate({ id, status: next });
    },
    [data, mutation]
  );
  return (
    <EntityListScreen
      title="Daily Todo"
      subtitle="Tap to toggle complete"
      icon="checkmark-circle-outline"
      items={data.map(t => ({
        id: t.id,
        title: t.title,
        subtitle: t.description,
        meta: t.status
      }))}
      isLoading={isLoading}
      isRefetching={isRefetching}
      onRefresh={() => void refetch()}
      onPressItem={onPressItem}
    />
  );
};
