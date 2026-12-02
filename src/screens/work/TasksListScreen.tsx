import React, { useCallback, useMemo, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { getApiErrorMessage } from "@api/client";
import { listTaskPeople, listTasks, type TaskAssigneeOption, type TaskListScope } from "@api/tasksApi";
import { AppDatePicker } from "@components/ui/AppDatePicker";
import { FilterSearchSelectField } from "@components/ui/FilterSearchSelectField";
import { FilterSelectField } from "@components/ui/FilterSelectField";
import { EntityListScreen } from "@components/ui/EntityListScreen";
import { ListFilterButton } from "@components/ui/ListFilterButton";
import { ListFilterSheet } from "@components/ui/ListFilterSheet";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import { theme } from "@theme/theme";

const STATUS_OPTIONS = [
  { id: "Backlog", label: "Backlog" },
  { id: "Pending", label: "Pending" },
  { id: "In Progress", label: "In progress" },
  { id: "Blocked", label: "Blocked" },
  { id: "Done", label: "Done" },
  { id: "Cancelled", label: "Cancelled" }
];

const PRIORITY_OPTIONS = [
  { id: "Low", label: "Low" },
  { id: "Medium", label: "Medium" },
  { id: "High", label: "High" },
  { id: "Urgent", label: "Urgent" }
];

type TaskFilters = {
  search: string;
  status: string | null;
  priority: string | null;
  dueFrom: Date | null;
  dueTo: Date | null;
  assigneeId: string | null;
  ownerId: string | null;
  scope: TaskListScope;
};

const EMPTY_FILTERS: TaskFilters = {
  search: "",
  status: null,
  priority: null,
  dueFrom: null,
  dueTo: null,
  assigneeId: null,
  ownerId: null,
  scope: "team"
};

function toDateParam(date: Date | null): string | undefined {
  if (!date || Number.isNaN(date.getTime())) return undefined;
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatTaskSubtitle(priority?: string, assigneeNames?: string[]) {
  const parts: string[] = [];
  if (priority) parts.push(priority);
  if (assigneeNames?.length) parts.push(assigneeNames.join(", "));
  return parts.length > 0 ? parts.join(" · ") : undefined;
}

function personOptions(people: TaskAssigneeOption[]) {
  return people
    .filter(person => person.name && !/^super\s*admin$/i.test(person.name.trim()))
    .map(person => ({ id: person.id, label: person.name || "Unknown" }));
}

function activeFilterCount(filters: TaskFilters, canAssignAll: boolean): number {
  let count = 0;
  if (filters.search.trim()) count += 1;
  if (filters.status) count += 1;
  if (filters.priority) count += 1;
  if (filters.dueFrom) count += 1;
  if (filters.dueTo) count += 1;
  if (filters.assigneeId) count += 1;
  if (filters.ownerId) count += 1;
  if (filters.scope === "mine") count += 1;
  if (canAssignAll && filters.scope === "all") count += 1;
  return count;
}

export const TasksListScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { can } = usePermissions();
  const canAssignAll = can("tasks.assign");
  const [applied, setApplied] = useState<TaskFilters>(EMPTY_FILTERS);
  const [draft, setDraft] = useState<TaskFilters>(EMPTY_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const listParams = useMemo(() => {
    const scope = canAssignAll || applied.scope !== "all" ? applied.scope : "team";
    return {
      status: applied.status || undefined,
      priority: applied.priority || undefined,
      dueDateFrom: toDateParam(applied.dueFrom),
      dueDateTo: toDateParam(applied.dueTo),
      assignee: applied.assigneeId || undefined,
      owner: applied.ownerId || undefined,
      scope: applied.assigneeId ? undefined : scope
    };
  }, [applied, canAssignAll]);

  const { data, isLoading, isRefetching, isError, error, refetch } = useQuery({
    queryKey: ["tasks", listParams],
    queryFn: () => listTasks(listParams),
    placeholderData: keepPreviousData
  });

  const canSeeAllAssignees = canAssignAll || data?.visibility?.canViewAll === true;

  const { data: lookupPeople = [] } = useQuery({
    queryKey: ["task-people-lookup"],
    queryFn: listTaskPeople,
    retry: false
  });

  const assigneeChoices = useMemo(() => {
    if (canSeeAllAssignees && lookupPeople.length > 0) return personOptions(lookupPeople);
    return personOptions(data?.visibility?.visibleAssignees ?? []);
  }, [canSeeAllAssignees, data?.visibility?.visibleAssignees, lookupPeople]);

  const ownerChoices = useMemo(() => {
    if (lookupPeople.length > 0) return personOptions(lookupPeople);
    return personOptions(data?.visibility?.visibleAssignees ?? []);
  }, [data?.visibility?.visibleAssignees, lookupPeople]);

  const scopeOptions = useMemo(() => {
    const options = [{ id: "mine", label: "Assigned to me" }];
    if (canSeeAllAssignees) options.push({ id: "all", label: "All assignees" });
    return options;
  }, [canSeeAllAssignees]);

  const items = useMemo(() => {
    const q = applied.search.trim().toLowerCase();
    return (data?.tasks ?? [])
      .filter(task => {
        if (!q) return true;
        const title = task.title.toLowerCase();
        const description = String(task.description || "").toLowerCase();
        return title.includes(q) || description.includes(q);
      })
      .map(task => ({
        id: task.id,
        title: task.title,
        subtitle: formatTaskSubtitle(task.priority, task.assigneeNames),
        meta: task.dueDate ?? undefined,
        status: task.status
      }));
  }, [applied.search, data?.tasks]);

  const openFilters = () => {
    setDraft(applied);
    setFiltersOpen(true);
  };

  const applyFilters = () => {
    const next = { ...draft };
    if (!canSeeAllAssignees && next.scope === "all") next.scope = "team";
    setApplied(next);
    setFiltersOpen(false);
  };

  const clearDraft = () => setDraft(EMPTY_FILTERS);

  const openTask = useCallback(
    (taskId: string) => {
      navigation.navigate("TaskDetail", { taskId });
    },
    [navigation]
  );

  const subtitle = applied.assigneeId
    ? "Filtered by assignee"
    : applied.scope === "mine"
      ? "Assigned to you"
      : applied.scope === "all" && canSeeAllAssignees
        ? "All assignees"
        : "Your team";

  return (
    <EntityListScreen
      title="Tasks"
      subtitle={subtitle}
      icon="clipboard-outline"
      items={items}
      isLoading={isLoading}
      isRefetching={isRefetching}
      isError={isError}
      errorMessage={getApiErrorMessage(error, "Could not load tasks.")}
      onRetry={() => void refetch()}
      onRefresh={() => void refetch()}
      onPressItem={openTask}
      headerRight={
        <ListFilterButton activeCount={activeFilterCount(applied, canSeeAllAssignees)} onPress={openFilters} />
      }
      headerExtra={
        <ListFilterSheet
          visible={filtersOpen}
          title="Filter tasks"
          onClose={() => setFiltersOpen(false)}
          onApply={applyFilters}
          onClear={clearDraft}
        >
          <Text style={styles.hint}>
            {canSeeAllAssignees
              ? "Assignee and owner follow the same rules as the web Tasks page. Super Admin accounts are not listed."
              : "My team is the default. All assignees is available when your role can assign tasks. Super Admin accounts are not listed."}
          </Text>
          <TextInput
            value={draft.search}
            onChangeText={search => setDraft(current => ({ ...current, search }))}
            placeholder="Search title or description"
            placeholderTextColor={theme.colors.textSecondary}
            style={styles.search}
            autoCorrect={false}
          />
          <FilterSelectField
            label="Scope"
            allLabel="My team"
            options={scopeOptions}
            value={draft.scope === "team" ? null : draft.scope}
            onChange={id =>
              setDraft(current => ({
                ...current,
                scope: id === "mine" || id === "all" ? id : "team"
              }))
            }
          />
          <FilterSearchSelectField
            label="Assignee"
            allLabel="All assignees in scope"
            searchPlaceholder="Search assignee…"
            allowFreeText={false}
            options={assigneeChoices}
            value={draft.assigneeId}
            onChange={assigneeId => setDraft(current => ({ ...current, assigneeId }))}
          />
          <FilterSearchSelectField
            label="Owner"
            allLabel="All owners"
            searchPlaceholder="Search owner…"
            allowFreeText={false}
            options={ownerChoices}
            value={draft.ownerId}
            onChange={ownerId => setDraft(current => ({ ...current, ownerId }))}
          />
          <FilterSelectField
            label="Status"
            allLabel="All statuses"
            options={STATUS_OPTIONS}
            value={draft.status}
            onChange={status => setDraft(current => ({ ...current, status }))}
          />
          <FilterSelectField
            label="Priority"
            allLabel="All priorities"
            options={PRIORITY_OPTIONS}
            value={draft.priority}
            onChange={priority => setDraft(current => ({ ...current, priority }))}
          />
          <View style={styles.dateRow}>
            <View style={styles.dateCell}>
              <AppDatePicker
                label="Due from"
                value={draft.dueFrom}
                onChange={dueFrom => setDraft(current => ({ ...current, dueFrom }))}
                stacked
              />
            </View>
            <View style={styles.dateCell}>
              <AppDatePicker
                label="Due to"
                value={draft.dueTo}
                onChange={dueTo => setDraft(current => ({ ...current, dueTo }))}
                stacked
              />
            </View>
          </View>
        </ListFilterSheet>
      }
    />
  );
};

const styles = StyleSheet.create({
  hint: {
    fontSize: 12,
    lineHeight: 16,
    color: theme.colors.textSecondary,
    marginBottom: 8
  },
  search: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: theme.colors.text,
    marginBottom: 8
  },
  dateRow: {
    flexDirection: "row",
    gap: 8
  },
  dateCell: {
    flex: 1
  }
});
