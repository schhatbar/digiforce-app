import React from "react";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { getInterview } from "@api/interviewsApi";
import { EntityDetailScreen } from "@components/ui/EntityDetailScreen";
import type { RootStackParamList } from "@navigation/routes";

export const InterviewDetailScreen: React.FC = () => {
  const { interviewId } = useRoute<RouteProp<RootStackParamList, "InterviewDetail">>().params;
  const { data, isLoading } = useQuery({
    queryKey: ["interview", interviewId],
    queryFn: () => getInterview(interviewId)
  });
  return (
    <EntityDetailScreen
      title="Interview"
      subtitle={data?.candidateName}
      isLoading={isLoading}
      fields={[
        { label: "Type", value: data?.type },
        { label: "Status", value: data?.status },
        { label: "Scheduled", value: data?.scheduledAt },
        { label: "Notes", value: data?.notes }
      ]}
    />
  );
};
