import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { LeadListItem } from "@components/sales/LeadListItem";
import { LeadStageCountsBar } from "@components/sales/LeadStageCountsBar";
import { BookingBlockedBanner } from "@components/sales/BookingBlockedBanner";
import { LeadsFilterSheet, type LeadsFilterValues } from "@components/sales/LeadsFilterSheet";
import { SegmentedTabs } from "@components/ui/SegmentedTabs";
import { EmptyState } from "@components/ui/EmptyState";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { FloatingActionButton } from "@components/ui/FloatingActionButton";
import { ScreenFlatList } from "@components/ui/ScreenFlatList";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { getApiErrorMessage } from "@api/client";
import { getBookingStatus, getLeadsKanban, getSalesUserPicker } from "@api/salesApi";
import { listSalesCities } from "@api/citiesApi";
import { AppButton } from "@components/ui/AppButton";
import { getApiBaseUrl } from "@config/env";
import { usePermissions } from "@hooks/usePermissions";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import { useRootStackNavigation } from "@hooks/useRootStackNavigation";
import type { SalesLead, SpancoStage } from "@types/domain";
import { SPANCO_STAGES } from "@config/salesSpanco";
import { partitionLeadsByListTab, type LeadListTab } from "@utils/leadScheduleBucket";
import { leadMatchesCityFilter } from "@utils/leadCityFilter";
import { theme } from "@theme/theme";

export const SalesLeadsListScreen: React.FC = () => {
  const rootNavigation = useRootStackNavigation();
  const { canViewLeads, canManageLeads } = usePermissions();
  const { fabBottom } = useLayoutInsets();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState<LeadsFilterValues>({
    assigneeId: null,
    leadType: null,
    stage: null,
    city: null
  });
  const [isManualRefresh, setIsManualRefresh] = useState(false);
  const [listTab, setListTab] = useState<LeadListTab>("leads");
  const searchInputRef = useRef<TextInput>(null);

  const { data: assigneeOptions = [] } = useQuery({
    queryKey: ["sales-user-picker", "sales-only"],
    queryFn: () => getSalesUserPicker({ salesOnly: true }),
    enabled: canViewLeads
  });

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const { data: bookingStatus } = useQuery({
    queryKey: ["sales-leads-booking-status"],
    queryFn: getBookingStatus,
    enabled: canManageLeads
  });

  const { data: cityOptions = [] } = useQuery({
    queryKey: ["sales-cities"],
    queryFn: listSalesCities,
    enabled: canViewLeads
  });

  const goToCreate = useCallback(() => {
    rootNavigation.navigate("CreateLead");
  }, [rootNavigation]);

  const {
    data,
    isLoading,
    refetch,
    error
  } = useQuery({
    queryKey: ["sales-leads", debouncedQuery, filters.leadType, filters.assigneeId],
    queryFn: () =>
      getLeadsKanban({
        query: debouncedQuery,
        leadType: filters.leadType ?? undefined,
        assignedUserId: filters.assigneeId ?? undefined
      }),
    enabled: canViewLeads,
    retry: 1,
    placeholderData: keepPreviousData
  });

  const handleManualRefresh = useCallback(async () => {
    setIsManualRefresh(true);
    try {
      await refetch();
    } finally {
      setIsManualRefresh(false);
    }
  }, [refetch]);

  const partitioned = useMemo(() => {
    const all = data?.allLeads ?? [];
    const filtered = all
      .filter(lead => (filters.stage ? lead.stage === filters.stage : true))
      .filter(lead => leadMatchesCityFilter(lead, filters.city));
    return partitionLeadsByListTab(filtered);
  }, [data?.allLeads, filters.stage, filters.city]);

  const leads = useMemo(() => {
    if (listTab === "today") return partitioned.todayTab;
    if (listTab === "overdue") return partitioned.overdueTab;
    return partitioned.leadsTab;
  }, [listTab, partitioned]);

  const tabCounts = useMemo(
    () => ({
      leads: partitioned.leadsTab.length,
      today: partitioned.todayTab.length,
      overdue: partitioned.overdueTab.length
    }),
    [partitioned]
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.assigneeId != null) count += 1;
    if (filters.leadType != null) count += 1;
    if (filters.stage != null) count += 1;
    if (filters.city != null) count += 1;
    return count;
  }, [filters.assigneeId, filters.leadType, filters.stage, filters.city]);

  const openCount = data?.allLeads.length ?? 0;

  const stageCounts = useMemo(() => {
    const all = data?.allLeads ?? [];
    const cityFiltered = all.filter(lead => leadMatchesCityFilter(lead, filters.city));
    const counts = Object.fromEntries(SPANCO_STAGES.map(stage => [stage, 0])) as Record<
      SpancoStage,
      number
    >;
    cityFiltered.forEach(lead => {
      counts[lead.stage] = (counts[lead.stage] ?? 0) + 1;
    });
    return counts;
  }, [data?.allLeads, filters.city]);

  const handleStageFilter = useCallback((stage: SpancoStage | null) => {
    setFilters(prev => ({ ...prev, stage: stage ?? null }));
    setListTab("leads");
  }, []);

  const goToDetail = useCallback(
    (leadId: string) => {
      rootNavigation.navigate("LeadDetail", { leadId });
    },
    [rootNavigation]
  );

  const handleCityFilter = useCallback((city: string) => {
    const trimmed = city.trim();
    if (!trimmed) return;
    setFilters(prev => ({ ...prev, city: trimmed }));
    setListTab("leads");
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: SalesLead }) => (
      <View style={styles.item}>
        <LeadListItem
          lead={item}
          listTab={listTab}
          onPress={() => goToDetail(item.id)}
          onCityPress={handleCityFilter}
        />
      </View>
    ),
    [goToDetail, handleCityFilter, listTab]
  );

  const listEmpty = useMemo(() => {
    if (listTab === "today") {
      return (
        <EmptyState
          title="Nothing due today"
          message="No leads have a follow-up scheduled for today."
        />
      );
    }
    if (listTab === "overdue") {
      return (
        <EmptyState
          title="No overdue follow-ups"
          message="All follow-up dates are today or in the future."
        />
      );
    }
    return (
      <EmptyState
        title="No leads yet"
        message={
          canManageLeads
            ? "Tap + to add your first prospect."
            : "Adjust filters or check back later."
        }
      />
    );
  }, [canManageLeads, listTab]);

  if (!canViewLeads) {
    return (
      <ScreenLayout>
        <EmptyState
          title="No access"
          message="You need sales.leads.view or sales.leads.manage permission to see leads."
        />
      </ScreenLayout>
    );
  }

  if (isLoading && data == null) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  if (error && data == null) {
    const errorMessage = getApiErrorMessage(
      error,
      "Could not load leads. Check your connection and try again."
    );
    return (
      <ScreenLayout>
        <EmptyState
          title="Could not load leads"
          message={`${errorMessage}\n\nAPI: ${getApiBaseUrl()}`}
        />
        <View style={styles.retryWrap}>
          <AppButton label="Retry" onPress={() => void refetch()} />
        </View>
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout>
      <View style={styles.container}>
      <ScreenHeader
        title="SPANCO Pipeline"
        subtitle={`${openCount} open lead${openCount === 1 ? "" : "s"}`}
        icon="trending-up-outline"
      >
        <LeadStageCountsBar
          counts={stageCounts}
          selectedStage={(filters.stage as SpancoStage | null) ?? null}
          onStagePress={handleStageFilter}
        />
      </ScreenHeader>

      <View style={styles.searchRow}>
        <Ionicons name="search" size={18} color={theme.colors.textSecondary} />
        <TextInput
          ref={searchInputRef}
          style={styles.searchInput}
          placeholder="Search company, contact, phone, city, assignee..."
          placeholderTextColor={theme.colors.textSecondary}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          blurOnSubmit={false}
        />
        <Pressable
          style={[styles.filterBtn, activeFilterCount > 0 && styles.filterBtnActive]}
          onPress={() => setFiltersOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Open filters"
        >
          <Ionicons
            name="options-outline"
            size={20}
            color={
              activeFilterCount > 0 ? theme.colors.primaryDark : theme.colors.textSecondary
            }
          />
          {activeFilterCount > 0 ? (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <LeadsFilterSheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        values={filters}
        onChange={setFilters}
        assigneeOptions={assigneeOptions}
        cityOptions={cityOptions}
      />

      {canManageLeads && bookingStatus ? (
        <BookingBlockedBanner
          status={bookingStatus}
          onOpenLead={leadId => rootNavigation.navigate("LeadDetail", { leadId })}
        />
      ) : null}

      <View style={styles.tabsWrap}>
        <SegmentedTabs
          activeId={listTab}
          onChange={id => setListTab(id as LeadListTab)}
          options={[
            { id: "leads", label: "Leads", badge: tabCounts.leads },
            { id: "today", label: "Today's", badge: tabCounts.today },
            { id: "overdue", label: "Overdue", badge: tabCounts.overdue }
          ]}
        />
      </View>

      <ScreenFlatList
        data={leads}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        hasFab={canManageLeads}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="none"
        refreshControl={
          <RefreshControl
            refreshing={isManualRefresh}
            onRefresh={() => void handleManualRefresh()}
            tintColor={theme.colors.primary}
          />
        }
        ListEmptyComponent={listEmpty}
      />

      {canManageLeads ? (
        <FloatingActionButton
          label="New lead"
          onPress={goToCreate}
          icon="add"
          iconOnly
          bottom={fabBottom}
        />
      ) : null}
      </View>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    position: "relative"
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(2),
    marginHorizontal: theme.spacing(3),
    marginTop: theme.spacing(3),
    marginBottom: theme.spacing(1),
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: theme.colors.text,
    paddingVertical: 0
  },
  filterBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.background
  },
  filterBtnActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight
  },
  filterBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4
  },
  filterBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#FFFFFF"
  },
  list: {
    padding: theme.spacing(3),
    flexGrow: 1
  },
  tabsWrap: {
    marginHorizontal: theme.spacing(3),
    marginBottom: theme.spacing(2)
  },
  item: {
    marginBottom: theme.spacing(2)
  },
  retryWrap: {
    paddingHorizontal: theme.spacing(5),
    paddingBottom: theme.spacing(6)
  }
});
