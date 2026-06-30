import React, { useCallback, useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createDailyManualTodo,
  listDailyTodos,
  updateTodoStatus
} from "@api/todosApi";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { AppDatePicker } from "@components/ui/AppDatePicker";
import { AppTextInput } from "@components/ui/AppTextInput";
import { EntityListScreen } from "@components/ui/EntityListScreen";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { usePermissions } from "@hooks/usePermissions";
import { formatDateIso } from "@utils/dateFormat";
import { theme } from "@theme/theme";

export const DailyTodoScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const { canCreateDailyTodo } = usePermissions();
  const [viewDate, setViewDate] = useState<Date>(new Date());
  const [newTitle, setNewTitle] = useState("");
  const dateKey = formatDateIso(viewDate);

  const { data = [], isLoading, isRefetching, refetch, isError } = useQuery({
    queryKey: ["daily-todos", dateKey],
    queryFn: () => listDailyTodos(dateKey)
  });

  const toggleMutation = useMutationFeedback({
    mutationFn: ({ id, status }: { id: string; status: string }) => updateTodoStatus(id, status),
    successMessage: "Todo updated",
    errorMessage: "Could not update todo",
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["daily-todos", dateKey] })
  });

  const createMutation = useMutationFeedback({
    mutationFn: () =>
      createDailyManualTodo({
        title: newTitle.trim(),
        date: dateKey
      }),
    successMessage: "Todo added",
    errorMessage: "Could not add todo",
    onSuccess: () => {
      setNewTitle("");
      void queryClient.invalidateQueries({ queryKey: ["daily-todos", dateKey] });
    }
  });

  const onPressItem = useCallback(
    (id: string) => {
      const todo = data.find(t => t.id === id);
      if (todo == null) return;
      const next = todo.status === "completed" ? "pending" : "completed";
      if (next === "completed") {
        Alert.alert("Complete todo", `Mark "${todo.title}" as done?`, [
          { text: "Cancel", style: "cancel" },
          { text: "Complete", onPress: () => toggleMutation.mutate({ id, status: next }) }
        ]);
        return;
      }
      toggleMutation.mutate({ id, status: next });
    },
    [data, toggleMutation]
  );

  return (
    <EntityListScreen
      title="Daily Todo"
      subtitle={`Tasks for ${dateKey}`}
      icon="checkmark-circle-outline"
      items={data.map(t => ({
        id: t.id,
        title: t.title,
        subtitle: t.description,
        meta: t.status
      }))}
      isLoading={isLoading}
      isRefetching={isRefetching}
      isError={isError}
      onRetry={() => void refetch()}
      onRefresh={() => void refetch()}
      onPressItem={onPressItem}
      headerExtra={
        <View style={styles.headerExtra}>
          <AppCard style={styles.dateCard}>
            <AppDatePicker label="View date" value={viewDate} onChange={setViewDate} />
          </AppCard>
          {canCreateDailyTodo ? (
            <AppCard style={styles.createCard}>
              <AppTextInput
                label="New todo"
                value={newTitle}
                onChangeText={setNewTitle}
                placeholder="What do you need to do?"
              />
              <AppButton
                label="Add todo"
                onPress={() => createMutation.mutate(undefined)}
                loading={createMutation.isPending}
                disabled={!newTitle.trim()}
              />
            </AppCard>
          ) : null}
        </View>
      }
    />
  );
};

const styles = StyleSheet.create({
  headerExtra: {
    paddingHorizontal: theme.spacing(3),
    gap: theme.spacing(2),
    marginBottom: theme.spacing(1)
  },
  dateCard: {
    marginTop: theme.spacing(2)
  },
  createCard: {
    gap: theme.spacing(2)
  }
});
