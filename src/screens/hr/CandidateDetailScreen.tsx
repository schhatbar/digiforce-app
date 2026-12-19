import React from "react";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { getCandidate } from "@api/candidatesApi";
import { EntityDetailScreen } from "@components/ui/EntityDetailScreen";
import type { RootStackParamList } from "@navigation/routes";
import { CustomFieldsCard } from "@components/customFields/CustomFieldsCard";

export const CandidateDetailScreen: React.FC = () => {
  const { candidateId } = useRoute<RouteProp<RootStackParamList, "CandidateDetail">>().params;
  const { data, isLoading } = useQuery({
    queryKey: ["candidate", candidateId],
    queryFn: () => getCandidate(candidateId)
  });
  return (
    <EntityDetailScreen
      title={data?.name ?? "Candidate"}
      isLoading={isLoading}
      fields={[
        { label: "Email", value: data?.email },
        { label: "Phone", value: data?.phone },
        { label: "Location", value: data?.location },
        { label: "Experience", value: data?.yearsOfExperience != null ? `${data.yearsOfExperience} yrs` : undefined },
        { label: "Status", value: data?.status }
      ]}
      extra={<CustomFieldsCard entity="candidate" values={data?.customFields} />}
    />
  );
};
