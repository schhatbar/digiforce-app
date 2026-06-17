import React from "react";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { getClient } from "@api/clientsApi";
import { EntityDetailScreen } from "@components/ui/EntityDetailScreen";
import type { RootStackParamList } from "@navigation/routes";

export const ClientDetailScreen: React.FC = () => {
  const { clientId } = useRoute<RouteProp<RootStackParamList, "ClientDetail">>().params;
  const { data, isLoading } = useQuery({
    queryKey: ["client", clientId],
    queryFn: () => getClient(clientId)
  });

  return (
    <EntityDetailScreen
      title={data?.companyName ?? "Client"}
      subtitle={data?.contactPerson}
      isLoading={isLoading}
      fields={[
        { label: "Email", value: data?.email },
        { label: "Phone", value: data?.phone },
        { label: "Status", value: data?.status },
        { label: "Service", value: data?.serviceType },
        {
          label: "Feedback count",
          value: data?.feedbackCount != null ? String(data.feedbackCount) : undefined
        }
      ]}
    />
  );
};
