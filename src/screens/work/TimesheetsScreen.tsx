import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createTaskTimeLog, getMyTimeLogReport, listTasks, type TaskRow } from "@api/tasksApi";
import { getApiErrorMessage } from "@api/client";
import { BottomSheetModal, bottomSheetOptionStyles } from "@components/ui/BottomSheetModal";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { AppDatePicker } from "@components/ui/AppDatePicker";
import { AppTextInput } from "@components/ui/AppTextInput";
import { EntityListScreen } from "@components/ui/EntityListScreen";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { usePermissions } from "@hooks/usePermissions";
import { formatDateIso } from "@utils/dateFormat";
import { theme } from "@theme/theme";

function TaskPicker({
  tasks,
  selected,
  onSelect
}: {
  tasks: TaskRow[];
  selected: TaskRow | null;
  onSelect: (task: TaskRow) => void;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <>
      <View style={styles.pickerTrigger}>
        <Text style={styles.pickerLabel}>Task</Text>
        <Pressable style={styles.pickerButton} onPress={() => setVisible(true)}>
          <Text style={styles.pickerButtonText}>
            {selected?.title ?? "Select task"}
          </Text>
        </Pressable>
      </View>
      <BottomSheetModal
        visible={visible}
        onClose={() => setVisible(false)}
        title="Select task"
        scrollable
        maxHeight="70%"
      >
        {tasks.map(task => (
          <Pressable
            key={task.id}
            style={[
              bottomSheetOptionStyles.option,
              task.id === selected?.id && bottomSheetOptionStyles.optionSelected
            ]}
            onPress={() => {
              onSelect(task);
              setVisible(false);
            }}
          >
            <Text
              style={[
                bottomSheetOptionStyles.optionText,
                task.id === selected?.id && bottomSheetOptionStyles.optionTextSelected
              ]}
            >
              {task.title}
            </Text>
          </Pressable>
        ))}
      </BottomSheetModal>
    </>
  );
}

export const TimesheetsScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const { canCreateTimeLog } = usePermissions();
  const [fromDate, setFromDate] = useState<Date | null>(null);
  const [toDate, setToDate] = useState<Date | null>(null);
  const [selectedTask, setSelectedTask] = useState<TaskRow | null>(null);
  const [workDate, setWorkDate] = useState<Date | null>(new Date());
  const [minutes, setMinutes] = useState("");
  const [note, setNote] = useState("");

  const { data: taskList } = useQuery({
    queryKey: ["tasks"],
    queryFn: () => listTasks(),
    enabled: canCreateTimeLog
  });
  const tasks = taskList?.tasks ?? [];

  const { data = [], isLoading, isRefetching, isError, error, refetch } = useQuery({
    queryKey: ["timesheets", fromDate, toDate],
    queryFn: () =>
      getMyTimeLogReport({
        from: fromDate != null ? formatDateIso(fromDate) : undefined,
        to: toDate != null ? formatDateIso(toDate) : undefined
      })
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

  const logMutation = useMutationFeedback({
    mutationFn: () =>
      createTaskTimeLog(selectedTask!.id, {
        workDate: formatDateIso(workDate ?? new Date()),
        minutes: Number(minutes),
        note: note.trim()
      }),
    successMessage: "Time logged",
    errorMessage: "Could not log time",
    onSuccess: () => {
      setMinutes("");
      setNote("");
      void queryClient.invalidateQueries({ queryKey: ["timesheets"] });
    }
  });

  const logTimeSection = (
    <>
      <AppCard style={styles.logCard}>
        <Text style={styles.sectionTitle}>Date range</Text>
        <AppDatePicker label="From" value={fromDate} onChange={setFromDate} />
        <AppDatePicker label="To" value={toDate} onChange={setToDate} minimumDate={fromDate ?? undefined} />
      </AppCard>
      {canCreateTimeLog ? (
      <AppCard style={styles.logCard}>
        <Text style={styles.sectionTitle}>Log time</Text>
        <TaskPicker tasks={tasks} selected={selectedTask} onSelect={setSelectedTask} />
        <AppDatePicker label="Work date" value={workDate} onChange={setWorkDate} />
        <AppTextInput
          label="Minutes"
          value={minutes}
          onChangeText={setMinutes}
          keyboardType="number-pad"
        />
        <AppTextInput
          label="Note"
          value={note}
          onChangeText={setNote}
          multiline
          numberOfLines={3}
        />
        <AppButton
          label="Log time"
          onPress={() => logMutation.mutate(undefined)}
          loading={logMutation.isPending}
          disabled={selectedTask == null || !minutes.trim() || !note.trim()}
        />
      </AppCard>
      ) : null}
    </>
  );

  return (
    <EntityListScreen
      title="Timesheets"
      subtitle="Your time logs"
      icon="time-outline"
      items={items}
      isLoading={isLoading}
      isRefetching={isRefetching}
      isError={isError}
      errorMessage={getApiErrorMessage(error, "Could not load time logs.")}
      onRetry={() => void refetch()}
      onRefresh={() => void refetch()}
      onPressItem={() => undefined}
      headerExtra={logTimeSection}
    />
  );
};

const styles = StyleSheet.create({
  logCard: {
    marginHorizontal: theme.spacing(3),
    marginTop: theme.spacing(2)
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(2)
  },
  pickerTrigger: {
    marginBottom: theme.spacing(2)
  },
  pickerLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(1)
  },
  pickerButton: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 8,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    backgroundColor: theme.colors.surface
  },
  pickerButtonText: {
    fontSize: 16,
    color: theme.colors.text,
    fontWeight: "500"
  }
});
