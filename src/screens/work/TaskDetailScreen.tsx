import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createTaskTimeLog, getTask, updateTask } from "@api/tasksApi";
import { BottomSheetModal, bottomSheetOptionStyles } from "@components/ui/BottomSheetModal";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { AppDatePicker } from "@components/ui/AppDatePicker";
import { AppTextInput } from "@components/ui/AppTextInput";
import { KeyboardAwareScrollView } from "@components/ui/KeyboardAwareScrollView";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import { formatDateIso } from "@utils/dateFormat";
import { theme } from "@theme/theme";

const TASK_STATUSES = ["Backlog", "Pending", "In Progress", "Done", "Blocked", "Cancelled"];

function TaskStatusPicker({
  value,
  onSelect,
  disabled
}: {
  value: string;
  onSelect: (status: string) => void;
  disabled?: boolean;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <>
      <View style={styles.pickerTrigger}>
        <Text style={styles.pickerLabel}>Status</Text>
        <Pressable
          style={[styles.pickerButton, disabled && styles.pickerDisabled]}
          onPress={() => !disabled && setVisible(true)}
          disabled={disabled}
        >
          <Text style={styles.pickerButtonText}>{value}</Text>
        </Pressable>
      </View>
      <BottomSheetModal visible={visible} onClose={() => setVisible(false)} title="Select status">
        {TASK_STATUSES.map(status => (
          <Pressable
            key={status}
            style={[
              bottomSheetOptionStyles.option,
              status === value && bottomSheetOptionStyles.optionSelected
            ]}
            onPress={() => {
              onSelect(status);
              setVisible(false);
            }}
          >
            <Text
              style={[
                bottomSheetOptionStyles.optionText,
                status === value && bottomSheetOptionStyles.optionTextSelected
              ]}
            >
              {status}
            </Text>
          </Pressable>
        ))}
      </BottomSheetModal>
    </>
  );
}

export const TaskDetailScreen: React.FC = () => {
  const { taskId } = useRoute<RouteProp<RootStackParamList, "TaskDetail">>().params;
  const queryClient = useQueryClient();
  const { canUpdateTasks, canCreateTimeLog } = usePermissions();

  const [status, setStatus] = useState("Pending");
  const [workDate, setWorkDate] = useState<Date | null>(new Date());
  const [minutes, setMinutes] = useState("");
  const [note, setNote] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["task", taskId],
    queryFn: () => getTask(taskId)
  });

  useEffect(() => {
    if (data?.status) {
      setStatus(data.status);
    }
  }, [data?.status]);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["task", taskId] });
    void queryClient.invalidateQueries({ queryKey: ["tasks"] });
    void queryClient.invalidateQueries({ queryKey: ["timesheets"] });
  };

  const updateMutation = useMutationFeedback({
    mutationFn: (nextStatus: string) => updateTask(taskId, { status: nextStatus }),
    successMessage: "Task updated",
    errorMessage: "Could not update task",
    onSuccess: invalidate
  });

  const timeLogMutation = useMutationFeedback({
    mutationFn: () =>
      createTaskTimeLog(taskId, {
        workDate: formatDateIso(workDate ?? new Date()),
        minutes: Number(minutes),
        note: note.trim()
      }),
    successMessage: "Time logged",
    errorMessage: "Could not log time",
    onSuccess: () => {
      setMinutes("");
      setNote("");
      invalidate();
    }
  });

  if (isLoading) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  if (data == null) {
    return (
      <ScreenLayout>
        <ScreenHeader title="Task not found" />
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout variant="content">
      <KeyboardAwareScrollView
        contentContainerStyle={styles.content}
      >
        <ScreenHeader title={data.title} subtitle={data.priority} />

        <AppCard>
          <DetailField label="Due date" value={data.dueDate} />
          <DetailField label="Description" value={data.description} />
          {data.assigneeNames?.length ? (
            <DetailField label="Assignees" value={data.assigneeNames.join(", ")} />
          ) : null}
          <TaskStatusPicker
            value={status}
            onSelect={next => {
              setStatus(next);
              if (canUpdateTasks) {
                updateMutation.mutate(next);
              }
            }}
            disabled={!canUpdateTasks || updateMutation.isPending}
          />
        </AppCard>

        {canCreateTimeLog ? (
          <AppCard style={styles.timeLogCard}>
            <Text style={styles.sectionTitle}>Log time</Text>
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
              onPress={() => timeLogMutation.mutate(undefined)}
              loading={timeLogMutation.isPending}
              disabled={!minutes.trim() || !note.trim()}
            />
          </AppCard>
        ) : null}
      </KeyboardAwareScrollView>
    </ScreenLayout>
  );
};

function DetailField({ label, value }: { label: string; value?: string | null }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{value?.trim() ? value : "—"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing(3)
  },
  field: {
    marginBottom: theme.spacing(3)
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    textTransform: "uppercase",
    marginBottom: theme.spacing(0.5)
  },
  fieldValue: {
    fontSize: 16,
    color: theme.colors.text,
    lineHeight: 22
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(2)
  },
  timeLogCard: {
    marginTop: theme.spacing(3)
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
  pickerDisabled: {
    opacity: 0.6
  },
  pickerButtonText: {
    fontSize: 16,
    color: theme.colors.text,
    fontWeight: "500"
  }
});
