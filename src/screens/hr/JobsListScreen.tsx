import React, { useMemo, useState } from "react";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { getApiErrorMessage } from "@api/client";
import { listJobs } from "@api/jobsApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";
import { FilterSelectField } from "@components/ui/FilterSelectField";
import { ListFilterButton } from "@components/ui/ListFilterButton";
import { ListFilterSheet } from "@components/ui/ListFilterSheet";
import type { RootStackParamList } from "@navigation/routes";

const STATUS_OPTIONS = [
  { id: "draft", label: "Draft" },
  { id: "published", label: "Published" },
  { id: "closed", label: "Closed" }
];

export const JobsListScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { data = [], isLoading, isRefetching, isError, error, refetch } = useQuery({
    queryKey: ["jobs", search, statusFilter],
    queryFn: () =>
      listJobs({
        limit: 50,
        search: search.trim() || undefined,
        status: statusFilter ?? undefined
      })
  });
  const items = useMemo(
    () =>
      data.map(j => ({
        id: j.id,
        title: j.title,
        subtitle: j.department,
        meta: j.applicationCount != null ? `${j.applicationCount} applications` : j.status,
        status: j.status
      })),
    [data]
  );
  return (
    <EntityListScreen
      title="Jobs"
      subtitle="Open positions"
      icon="briefcase-outline"
      items={items}
      isLoading={isLoading}
      isRefetching={isRefetching}
      isError={isError}
      errorMessage={getApiErrorMessage(error, "Could not load jobs.")}
      onRetry={() => void refetch()}
      onRefresh={() => void refetch()}
      onPressItem={id => navigation.navigate("JobDetail", { jobId: id })}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search jobs..."
      headerRight={
        <ListFilterButton
          activeCount={statusFilter ? 1 : 0}
          onPress={() => {
            setDraftStatus(statusFilter);
            setFiltersOpen(true);
          }}
        />
      }
      headerExtra={
        <ListFilterSheet
          visible={filtersOpen}
          title="Filter jobs"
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
      }
    />
  );
};
