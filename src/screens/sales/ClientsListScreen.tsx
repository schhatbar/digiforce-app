import React, { useMemo, useState } from "react";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { listClients } from "@api/clientsApi";
import { getApiErrorMessage } from "@api/client";
import { EntityListScreen } from "@components/ui/EntityListScreen";
import { FloatingActionButton } from "@components/ui/FloatingActionButton";
import { EmptyState } from "@components/ui/EmptyState";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { usePermissions } from "@hooks/usePermissions";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import type { RootStackParamList } from "@navigation/routes";

export const ClientsListScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { canViewClients, canCreateClients } = usePermissions();
  const { fabBottom } = useLayoutInsets();
  const [search, setSearch] = useState("");
  const { data, isLoading, isRefetching, isError, error, refetch } = useQuery({
    queryKey: ["clients", search],
    queryFn: () => listClients({ search: search.trim() || undefined, limit: 50 }),
    enabled: canViewClients
  });
  const items = useMemo(
    () =>
      (data?.clients ?? []).map(c => ({
        id: c.id,
        title: c.companyName,
        subtitle: c.contactPerson,
        meta: c.status
      })),
    [data?.clients]
  );
  if (!canViewClients) {
    return (
      <ScreenLayout>
        <EmptyState title="No access" message="You need clients.view permission." />
      </ScreenLayout>
    );
  }
  return (
    <>
      <EntityListScreen
        title="Clients"
        subtitle="Client directory"
        icon="business-outline"
        items={items}
        isLoading={isLoading}
        isRefetching={isRefetching}
        isError={isError}
        errorMessage={getApiErrorMessage(error, "Could not load clients.")}
        onRetry={() => void refetch()}
        onRefresh={() => void refetch()}
        onPressItem={id => navigation.navigate("ClientDetail", { clientId: id })}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search clients..."
        hasFab={canCreateClients}
      />
      {canCreateClients ? (
        <FloatingActionButton
          label="New client"
          icon="add"
          bottom={fabBottom}
          onPress={() => navigation.navigate("CreateClient")}
        />
      ) : null}
    </>
  );
};
