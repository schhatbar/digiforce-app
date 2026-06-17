import React from "react";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { getEmployee } from "@api/employeesApi";
import { EntityDetailScreen } from "@components/ui/EntityDetailScreen";
import type { RootStackParamList } from "@navigation/routes";

export const EmployeeDetailScreen: React.FC = () => {
  const { employeeId } = useRoute<RouteProp<RootStackParamList, "EmployeeDetail">>().params;
  const { data, isLoading } = useQuery({
    queryKey: ["employee", employeeId],
    queryFn: () => getEmployee(employeeId)
  });
  return (
    <EntityDetailScreen
      title={data?.name ?? "Employee"}
      isLoading={isLoading}
      fields={[
        { label: "Email", value: data?.email },
        { label: "Designation", value: data?.designation },
        { label: "Department", value: data?.department },
        { label: "Status", value: data?.status }
      ]}
    />
  );
};
