import React from "react";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { getJob } from "@api/jobsApi";
import { EntityDetailScreen } from "@components/ui/EntityDetailScreen";
import type { RootStackParamList } from "@navigation/routes";

export const JobDetailScreen: React.FC = () => {
  const { jobId } = useRoute<RouteProp<RootStackParamList, "JobDetail">>().params;
  const { data, isLoading } = useQuery({
    queryKey: ["job", jobId],
    queryFn: () => getJob(jobId)
  });
  return (
    <EntityDetailScreen
      title={data?.title ?? "Job"}
      isLoading={isLoading}
      fields={[
        { label: "Department", value: data?.department },
        { label: "Location", value: data?.location },
        { label: "Status", value: data?.status },
        { label: "Description", value: data?.description }
      ]}
    />
  );
};
