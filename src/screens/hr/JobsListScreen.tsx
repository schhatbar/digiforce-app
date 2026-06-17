import React, { useMemo } from "react";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { listJobs } from "@api/jobsApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";
import type { RootStackParamList } from "@navigation/routes";

export const JobsListScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { data = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ["jobs"],
    queryFn: () => listJobs({ limit: 50 })
  });
  const items = useMemo(
    () =>
      data.map(j => ({
        id: j.id,
        title: j.title,
        subtitle: j.department,
        meta: j.applicationCount != null ? `${j.applicationCount} applications` : j.status
      })),
    [data]
  );
  return (
    <EntityListScreen
      title="Jobs"
      subtitle="Open positions"
      icon="briefcase-outline"
      items={items}
      isLoading={isLoading}
      isRefetching={isRefetching}
      onRefresh={() => void refetch()}
      onPressItem={id => navigation.navigate("JobDetail", { jobId: id })}
    />
  );
};
