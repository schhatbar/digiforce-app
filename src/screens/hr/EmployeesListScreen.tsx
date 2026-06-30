import React, { useMemo, useState } from "react";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { getApiErrorMessage } from "@api/client";
import { listEmployees } from "@api/employeesApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";
import type { RootStackParamList } from "@navigation/routes";

export const EmployeesListScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [search, setSearch] = useState("");
  const { data = [], isLoading, isRefetching, isError, error, refetch } = useQuery({
    queryKey: ["employees", search],
    queryFn: () => listEmployees({ search: search.trim() || undefined })
  });
  const items = useMemo(
    () =>
      data.map(e => ({
        id: e.id,
        title: e.name,
        subtitle: e.designation,
        meta: e.department,
        status: e.status
      })),
    [data]
  );
  return (
    <EntityListScreen
      title="Employees"
      subtitle="Directory"
      icon="people-outline"
      items={items}
      isLoading={isLoading}
      isRefetching={isRefetching}
      isError={isError}
      errorMessage={getApiErrorMessage(error, "Could not load employees.")}
      onRetry={() => void refetch()}
      onRefresh={() => void refetch()}
      onPressItem={id => navigation.navigate("EmployeeDetail", { employeeId: id })}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search employees..."
    />
  );
};
