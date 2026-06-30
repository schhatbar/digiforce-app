import React, { useCallback, useMemo, useState } from "react";
import { View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { getApiErrorMessage } from "@api/client";
import { listTasks } from "@api/tasksApi";
import { FilterBar } from "@components/FilterBar";
import { EntityListScreen } from "@components/ui/EntityListScreen";
import type { RootStackParamList } from "@navigation/routes";

const STATUS_OPTIONS = [
  { id: "todo", label: "To do" },
  { id: "in_progress", label: "In progress" },
  { id: "done", label: "Done" },
  { id: "blocked", label: "Blocked" }
];

export const TasksListScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const { data = [], isLoading, isRefetching, isError, error, refetch } = useQuery({
    queryKey: ["tasks", statusFilter],
    queryFn: () => listTasks({ status: statusFilter ?? undefined })
  });
  const items = useMemo(
    () =>
      data.map(t => ({
        id: t.id,
        title: t.title,
        subtitle: t.priority,
        meta: t.dueDate ?? undefined,
        status: t.status
      })),
    [data]
  );

  const openTask = useCallback(
    (taskId: string) => {
      navigation.navigate("TaskDetail", { taskId });
    },
    [navigation]
  );

  return (
    <EntityListScreen
      title="Tasks"
      subtitle="Assigned work"
      icon="clipboard-outline"
      items={items}
      isLoading={isLoading}
      isRefetching={isRefetching}
      isError={isError}
      errorMessage={getApiErrorMessage(error, "Could not load tasks.")}
      onRetry={() => void refetch()}
      onRefresh={() => void refetch()}
      onPressItem={openTask}
      headerExtra={
        <View style={{ paddingHorizontal: 12, paddingTop: 8 }}>
          <FilterBar
            label="Status"
            options={STATUS_OPTIONS}
            selectedId={statusFilter}
            onSelect={setStatusFilter}
          />
        </View>
      }
    />
  );
};
