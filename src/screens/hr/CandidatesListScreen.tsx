import React, { useMemo } from "react";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { getApiErrorMessage } from "@api/client";
import { listCandidates } from "@api/candidatesApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";
import type { RootStackParamList } from "@navigation/routes";

export const CandidatesListScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [search, setSearch] = React.useState("");
  const { data = [], isLoading, isRefetching, isError, error, refetch } = useQuery({
    queryKey: ["candidates", search],
    queryFn: () => listCandidates({ search: search.trim() || undefined, limit: 50 })
  });
  const items = useMemo(
    () =>
      data.map(c => ({
        id: c.id,
        title: c.name,
        subtitle: c.email,
        meta: c.location,
        status: c.status
      })),
    [data]
  );
  return (
    <EntityListScreen
      title="Candidates"
      subtitle="Talent pool"
      icon="person-outline"
      items={items}
      isLoading={isLoading}
      isRefetching={isRefetching}
      isError={isError}
      errorMessage={getApiErrorMessage(error, "Could not load candidates.")}
      onRetry={() => void refetch()}
      onRefresh={() => void refetch()}
      onPressItem={id => navigation.navigate("CandidateDetail", { candidateId: id })}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search candidates..."
    />
  );
};
