import React, { useCallback, useState } from "react";
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  TextInput,
  View
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { ApplicationListItem } from "@components/ApplicationListItem";
import { FilterBar } from "@components/FilterBar";
import { EmptyState } from "@components/ui/EmptyState";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import {
  listApplications,
  type ApplicationsFilters
} from "@api/applicationsApi";
import type { RootStackParamList } from "@navigation/AppNavigator";
import type { ApplicationStage } from "@types/domain";
import { theme } from "@theme/theme";

const PAGE_SIZE = 20;
const STAGE_OPTIONS = [
  { id: "New", label: "New" },
  { id: "Screening", label: "Screening" },
  { id: "Interview", label: "Interview" },
  { id: "Offer", label: "Offer" },
  { id: "Hired", label: "Hired" },
  { id: "Rejected", label: "Rejected" }
];

export const ApplicationsListScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList, "Main">>();
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<string | null>(null);

  const filters: ApplicationsFilters = {
    query: query.trim() || undefined,
    stage: stageFilter ?? undefined
  };

  const {
    data,
    isLoading,
    isRefetching,
    refetch
  } = useQuery({
    queryKey: ["applications", page, filters],
    queryFn: () =>
      listApplications(page, PAGE_SIZE, filters)
  });

  const goToDetail = useCallback(
    (applicationId: string) => {
      const parent = navigation.getParent();
      if (parent != null) {
        (parent as unknown as NativeStackNavigationProp<RootStackParamList>).navigate(
          "ApplicationDetails",
          { applicationId }
        );
      }
    },
    [navigation]
  );

  const onRefresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  if (isLoading && (data?.data == null || data.data.length === 0)) {
    return (
      <ScreenLayout variant="content">
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  const applications = data?.data ?? [];

  return (
    <ScreenLayout variant="content">
      <View style={styles.container}>
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name or email..."
          placeholderTextColor={theme.colors.textSecondary}
          value={query}
          onChangeText={setQuery}
        />
      </View>
      <FilterBar
        label="Stage"
        options={STAGE_OPTIONS}
        selectedId={stageFilter}
        onSelect={setStageFilter}
      />
      <FlatList
        data={applications}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <ApplicationListItem
              application={item}
              onPress={() => goToDetail(item.id)}
            />
          </View>
        )}
        contentContainerStyle={
          applications.length === 0 ? styles.emptyList : styles.list
        }
        refreshControl={
          <RefreshControl
            refreshing={isRefetching && applications.length > 0}
            onRefresh={onRefresh}
          />
        }
        ListEmptyComponent={
          <EmptyState
            title="No applications"
            message="Adjust filters or check back later."
          />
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
  searchRow: {
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border
  },
  searchInput: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 8,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    fontSize: 16,
    color: theme.colors.text,
    backgroundColor: theme.colors.background
  },
  list: {
    padding: theme.spacing(3),
    paddingBottom: theme.spacing(6)
  },
  emptyList: {
    flexGrow: 1,
    padding: theme.spacing(3)
  },
  item: {
    marginBottom: theme.spacing(2)
  }
});
