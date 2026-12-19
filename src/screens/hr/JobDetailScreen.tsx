import React from "react";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { getJob } from "@api/jobsApi";
import { AppButton } from "@components/ui/AppButton";
import { EntityDetailScreen } from "@components/ui/EntityDetailScreen";
import type { RootStackParamList } from "@navigation/routes";
import { CustomFieldsCard } from "@components/customFields/CustomFieldsCard";

export const JobDetailScreen: React.FC = () => {
  const { jobId } = useRoute<RouteProp<RootStackParamList, "JobDetail">>().params;
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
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
      extra={<CustomFieldsCard entity="job" values={data?.customFields} />}
      actions={
        <AppButton
          label="View applications"
          onPress={() => navigation.navigate("ApplicationsList", { jobId })}
          variant="outline"
        />
      }
    />
  );
};
