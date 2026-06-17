import React from "react";
import { ScrollView, StyleSheet } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  clockIn,
  clockOut,
  getAttendanceToday,
  listMyAttendance
} from "@api/attendanceApi";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { SimpleListRow } from "@components/ui/SimpleListRow";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { theme } from "@theme/theme";

export const AttendanceScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const { data: today, isLoading } = useQuery({
    queryKey: ["attendance-today"],
    queryFn: getAttendanceToday
  });
  const { data: days = [] } = useQuery({
    queryKey: ["attendance-history"],
    queryFn: () => listMyAttendance()
  });
  const inMutation = useMutation({
    mutationFn: clockIn,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["attendance-today"] })
  });
  const outMutation = useMutation({
    mutationFn: clockOut,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["attendance-today"] })
  });
  if (isLoading) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }
  return (
    <ScreenLayout>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader title="Attendance" subtitle="Clock in and out" icon="finger-print-outline" />
        <AppCard style={styles.card}>
          <AppButton
            label="Clock in"
            onPress={() => inMutation.mutate()}
            loading={inMutation.isPending}
            disabled={today?.clockedIn === true && today?.clockedOut !== true}
          />
          <AppButton
            label="Clock out"
            onPress={() => outMutation.mutate()}
            loading={outMutation.isPending}
            disabled={today?.clockedIn !== true || today?.clockedOut === true}
          />
        </AppCard>
        {days.map(day => (
          <SimpleListRow
            key={day.date}
            title={day.date}
            subtitle={`In ${day.clockInAt ?? "—"} · Out ${day.clockOutAt ?? "—"}`}
            meta={day.totalMinutes != null ? `${day.totalMinutes} min` : undefined}
          />
        ))}
      </ScrollView>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  content: { padding: theme.spacing(3) },
  card: { gap: theme.spacing(2), marginBottom: theme.spacing(3) }
});
