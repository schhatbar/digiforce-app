import React, { useCallback, useState } from "react";
import {
  RefreshControl,
  StyleSheet,
  View
} from "react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { ApplicationListItem } from "@components/ApplicationListItem";
import { FilterSelectField } from "@components/ui/FilterSelectField";
import { ListFilterButton } from "@components/ui/ListFilterButton";
import { ListFilterSheet } from "@components/ui/ListFilterSheet";
import { EmptyState } from "@components/ui/EmptyState";
import { ErrorState } from "@components/ui/ErrorState";
import { ScreenFlatList } from "@components/ui/ScreenFlatList";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import {
  listApplications,
  type ApplicationsFilters
} from "@api/applicationsApi";
import { getApiErrorMessage } from "@api/client";
import type { RootStackParamList } from "@navigation/routes";
import { theme } from "@theme/theme";

const PAGE_SIZE = 20;
const STATUS_OPTIONS = [
  { id: "Open", label: "Open" },
  { id: "InReview", label: "In review" },
  { id: "Closed", label: "Closed" }
];

export const ApplicationsListScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, "ApplicationsList">>();
  const jobIdFilter = route.params?.jobId;
  const [page] = useState(0);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filters: ApplicationsFilters = {
    status: statusFilter ?? undefined,
    jobId: jobIdFilter
  };

  const { data, isLoading, isRefetching, isError, error, refetch } = useQuery({
    queryKey: ["applications", page, filters],
    queryFn: () => listApplications(page, PAGE_SIZE, filters)
  });

  const goToDetail = useCallback(
    (applicationId: string) => {
      navigation.navigate("ApplicationDetails", { applicationId });
    },
    [navigation]
  );

  if (isLoading && (data?.data == null || (data?.data?.length ?? 0) === 0)) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  if (isError && (data?.data == null || (data?.data?.length ?? 0) === 0)) {
    return (
      <ScreenLayout>
        <ErrorState
          message={getApiErrorMessage(error, "Could not load applications.")}
          onRetry={() => void refetch()}
        />
      </ScreenLayout>
    );
  }

  const applications = data?.data ?? [];

  return (
    <ScreenLayout>
      <View style={styles.container}>
        <ScreenHeader
          title="Applications"
          subtitle="Recruitment pipeline"
          icon="document-text-outline"
          right={
            <ListFilterButton
              activeCount={statusFilter ? 1 : 0}
              onPress={() => {
                setDraftStatus(statusFilter);
                setFiltersOpen(true);
              }}
            />
          }
        />
        <ListFilterSheet
          visible={filtersOpen}
          title="Filter applications"
          onClose={() => setFiltersOpen(false)}
          onApply={() => {
            setStatusFilter(draftStatus);
            setFiltersOpen(false);
          }}
          onClear={() => setDraftStatus(null)}
        >
          <FilterSelectField
            label="Status"
            allLabel="All statuses"
            options={STATUS_OPTIONS}
            value={draftStatus}
            onChange={setDraftStatus}
          />
        </ListFilterSheet>
        <ScreenFlatList
          data={applications}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <View style={styles.item}>
              <ApplicationListItem application={item} onPress={() => goToDetail(item.id)} />
            </View>
          )}
          contentContainerStyle={
            applications.length === 0 ? styles.emptyList : styles.list
          }
          refreshControl={
            <RefreshControl
              refreshing={isRefetching && applications.length > 0}
              onRefresh={() => void refetch()}
            />
          }
          ListEmptyComponent={
            <EmptyState title="No applications" message="Adjust filters or check back later." />
          }
        />
      </View>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  list: {
    padding: theme.spacing(3)
  },
  emptyList: {
    flexGrow: 1,
    padding: theme.spacing(3)
  },
  item: {
    marginBottom: theme.spacing(2)
  }
});
