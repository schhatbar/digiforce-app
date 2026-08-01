import React, { useCallback, useMemo, useState } from "react";
import { View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { getApiErrorMessage } from "@api/client";
import {
  listTasks,
  type TaskAssigneeOption,
  type TaskListScope
} from "@api/tasksApi";
import { FilterBar } from "@components/FilterBar";
import { FilterSelectField } from "@components/ui/FilterSelectField";
import { EntityListScreen } from "@components/ui/EntityListScreen";
import type { RootStackParamList } from "@navigation/routes";

const STATUS_OPTIONS = [
  { id: "Pending", label: "Pending" },
  { id: "In Progress", label: "In progress" },
  { id: "Done", label: "Done" },
  { id: "Blocked", label: "Blocked" }
];

const ASSIGNEE_MINE = "__mine__";
const ASSIGNEE_ALL = "__all__";

function buildListParams(statusFilter: string | null, assigneeFilter: string | null) {
  const params: {
    status?: string;
    assignee?: string;
    scope?: TaskListScope;
  } = {};

  if (statusFilter) {
    params.status = statusFilter;
  }

  if (assigneeFilter === ASSIGNEE_MINE) {
    params.scope = "mine";
  } else if (assigneeFilter === ASSIGNEE_ALL) {
    params.scope = "all";
  } else if (assigneeFilter) {
    params.assignee = assigneeFilter;
  } else {
    params.scope = "team";
  }

  return params;
}

function buildAssigneeOptions(
  visibleAssignees: TaskAssigneeOption[],
  canViewAll: boolean
) {
  const options = [{ id: ASSIGNEE_MINE, label: "Assigned to me" }];

  if (canViewAll) {
    options.push({ id: ASSIGNEE_ALL, label: "All assignees" });
  }

  visibleAssignees.forEach(user => {
    if (!options.some(option => option.id === user.id)) {
      options.push({ id: user.id, label: user.name });
    }
  });

  return options;
}

function formatTaskSubtitle(priority?: string, assigneeNames?: string[]) {
  const parts: string[] = [];
  if (priority) parts.push(priority);
  if (assigneeNames?.length) parts.push(assigneeNames.join(", "));
  return parts.length > 0 ? parts.join(" · ") : undefined;
}

export const TasksListScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [assigneeFilter, setAssigneeFilter] = useState<string | null>(null);

  const listParams = useMemo(
    () => buildListParams(statusFilter, assigneeFilter),
    [assigneeFilter, statusFilter]
  );

  const { data, isLoading, isRefetching, isError, error, refetch } = useQuery({
    queryKey: ["tasks", listParams],
    queryFn: () => listTasks(listParams),
    placeholderData: keepPreviousData
  });

  const assigneeOptions = useMemo(
    () =>
      buildAssigneeOptions(
        data?.visibility.visibleAssignees ?? [],
        data?.visibility.canViewAll === true
      ),
    [data?.visibility.canViewAll, data?.visibility.visibleAssignees]
  );

  const items = useMemo(
    () =>
      (data?.tasks ?? []).map(task => ({
        id: task.id,
        title: task.title,
        subtitle: formatTaskSubtitle(task.priority, task.assigneeNames),
        meta: task.dueDate ?? undefined,
        status: task.status
      })),
    [data?.tasks]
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
          <FilterSelectField
            label="Assignee"
            allLabel="My team"
            options={assigneeOptions}
            value={assigneeFilter}
            onChange={setAssigneeFilter}
          />
        </View>
      }
    />
  );
};
