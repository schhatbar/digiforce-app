import React, { useMemo, useState } from "react";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { listCandidates } from "@api/candidatesApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";
import type { RootStackParamList } from "@navigation/routes";

export const CandidatesListScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [search, setSearch] = React.useState("");
  const { data = [], isLoading, isRefetching, refetch } = useQuery({
    queryKey: ["candidates", search],
    queryFn: () => listCandidates({ search: search.trim() || undefined, limit: 50 })
  });
  const items = useMemo(
    () =>
      data.map(c => ({
        id: c.id,
        title: c.name,
        subtitle: c.email,
        meta: c.location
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
      onRefresh={() => void refetch()}
      onPressItem={id => navigation.navigate("CandidateDetail", { candidateId: id })}
      searchValue={search}
      onSearchChange={setSearch}
    />
  );
};
