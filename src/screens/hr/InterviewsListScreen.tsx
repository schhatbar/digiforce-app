import React, { useMemo } from "react";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { listInterviews } from "@api/interviewsApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";
import type { RootStackParamList } from "@navigation/routes";

export const InterviewsListScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { data = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ["interviews"],
    queryFn: () => listInterviews({ limit: 50 })
  });
  const items = useMemo(
    () =>
      data.map(i => ({
        id: i.id,
        title: i.candidateName ?? "Interview",
        subtitle: i.jobTitle,
        meta: i.scheduledAt ?? i.status
      })),
    [data]
  );
  return (
    <EntityListScreen
      title="Interviews"
      subtitle="Schedule and status"
      icon="calendar-outline"
      items={items}
      isLoading={isLoading}
      isRefetching={isRefetching}
      onRefresh={() => void refetch()}
      onPressItem={id => navigation.navigate("InterviewDetail", { interviewId: id })}
    />
  );
};
