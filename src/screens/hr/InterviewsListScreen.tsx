import React, { useMemo } from "react";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { getApiErrorMessage } from "@api/client";
import { listInterviews } from "@api/interviewsApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";
import { FloatingActionButton } from "@components/ui/FloatingActionButton";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";

function formatScheduledMeta(value?: string, status?: string): string {
  if (value == null || value === "") return status ?? "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  const label = parsed.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
  return status != null && status !== "" ? `${label} · ${status}` : label;
}

export const InterviewsListScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { canCreateInterview } = usePermissions();
  const { fabBottom } = useLayoutInsets();
  const { data = [], isLoading, isRefetching, isError, error, refetch } = useQuery({
    queryKey: ["interviews"],
    queryFn: () => listInterviews({ limit: 50 })
  });
  const items = useMemo(
    () =>
      data.map(i => ({
        id: i.id,
        title: i.candidateName ?? "Interview",
        subtitle: i.jobTitle,
        meta: formatScheduledMeta(i.scheduledAt, undefined),
        status: i.status
      })),
    [data]
  );
  return (
    <>
      <EntityListScreen
        title="Interviews"
        subtitle="Schedule and status"
        icon="calendar-outline"
        items={items}
        isLoading={isLoading}
        isRefetching={isRefetching}
        isError={isError}
        errorMessage={getApiErrorMessage(error, "Could not load interviews.")}
        onRetry={() => void refetch()}
        onRefresh={() => void refetch()}
        onPressItem={id => navigation.navigate("InterviewDetail", { interviewId: id })}
        hasFab={canCreateInterview}
      />
      {canCreateInterview ? (
        <FloatingActionButton
          label="Schedule"
          icon="add"
          bottom={fabBottom}
          onPress={() => navigation.navigate("ScheduleInterview")}
        />
      ) : null}
    </>
  );
};
