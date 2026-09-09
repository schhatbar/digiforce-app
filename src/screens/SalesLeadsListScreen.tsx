import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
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
import { getBookingStatus, getSalesUserPicker, listSalesLeads } from "@api/salesApi";
import { listSalesCities } from "@api/citiesApi";
import { AppButton } from "@components/ui/AppButton";
import { getApiBaseUrl } from "@config/env";
import { usePermissions } from "@hooks/usePermissions";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import { useRootStackNavigation } from "@hooks/useRootStackNavigation";
import type { SalesLead, SpancoStage } from "@types/domain";
import { SPANCO_STAGES, STAGE_LABELS } from "@config/salesSpanco";
import {
  buildSupplementalDueByLeadId,
  getEffectiveFollowUpAt,
  type LeadListTab
} from "@utils/leadScheduleBucket";
import { normalizeBookingStatus } from "@utils/bookingStatusUtils";
import { theme } from "@theme/theme";

const PAGE_SIZE = 20;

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
    enabled: canViewLeads
  });

  const { data: cityOptions = [] } = useQuery({
    queryKey: ["sales-cities"],
    queryFn: listSalesCities,
    enabled: canViewLeads
  });

  const goToCreate = useCallback(() => {
    rootNavigation.navigate("CreateLead");
  }, [rootNavigation]);

  const listQueryKey = useMemo(
    () =>
      [
        "sales-leads",
        listTab,
        debouncedQuery,
        filters.leadType,
        filters.assigneeId,
        filters.stage,
        filters.city
      ] as const,
    [
      listTab,
      debouncedQuery,
      filters.leadType,
      filters.assigneeId,
      filters.stage,
      filters.city
    ]
  );

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
    error,
    isFetching
  } = useInfiniteQuery({
    queryKey: listQueryKey,
    queryFn: ({ pageParam }) =>
      listSalesLeads({
        page: pageParam,
        limit: PAGE_SIZE,
        query: debouncedQuery || undefined,
        leadType: filters.leadType ?? undefined,
        assignedUserId: filters.assigneeId ?? undefined,
        stage: (filters.stage as SpancoStage | null) ?? undefined,
        city: filters.city ?? undefined,
        listTab
      }),
    initialPageParam: 1,
    getNextPageParam: lastPage =>
      lastPage.pagination.hasMore ? lastPage.pagination.page + 1 : undefined,
    enabled: canViewLeads,
    retry: 1
  });

  const handleManualRefresh = useCallback(async () => {
    setIsManualRefresh(true);
    try {
      await refetch();
    } finally {
      setIsManualRefresh(false);
    }
  }, [refetch]);

  const supplementalDueByLeadId = useMemo(
    () => buildSupplementalDueByLeadId(bookingStatus),
    [bookingStatus]
  );

  const leads = useMemo(
    () => data?.pages.flatMap(page => page.leads) ?? [],
    [data?.pages]
  );

  const firstPage = data?.pages[0];
  const tabCounts = useMemo(
    () => ({
      leads: firstPage?.tabCounts.leads ?? 0,
      today: firstPage?.tabCounts.today ?? 0,
      overdue: firstPage?.tabCounts.overdue ?? 0
    }),
    [firstPage?.tabCounts]
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.assigneeId != null) count += 1;
    if (filters.leadType != null) count += 1;
    if (filters.stage != null) count += 1;
    if (filters.city != null) count += 1;
    return count;
  }, [filters.assigneeId, filters.leadType, filters.stage, filters.city]);

  const openCount = firstPage?.openCount ?? 0;

  const bookingBannerItems = useMemo(() => {
    if (!bookingStatus) return [];
    return normalizeBookingStatus(bookingStatus, new Map()).actionableItems;
  }, [bookingStatus]);

  const stageCounts = useMemo(() => {
    const counts = Object.fromEntries(SPANCO_STAGES.map(stage => [stage, 0])) as Record<
      SpancoStage,
      number
    >;
    const fromApi = firstPage?.stageCounts;
    if (fromApi) {
      SPANCO_STAGES.forEach(stage => {
        counts[stage] = fromApi[stage] ?? 0;
      });
    }
    return counts;
  }, [firstPage?.stageCounts]);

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

  const handleEndReached = useCallback(() => {
    if (!hasNextPage || isFetchingNextPage || isFetching) return;
    void fetchNextPage();
  }, [fetchNextPage, hasNextPage, isFetching, isFetchingNextPage]);

  const renderItem = useCallback(
    ({ item }: { item: SalesLead }) => (
      <View style={styles.item}>
        <LeadListItem
          lead={item}
          listTab={listTab}
          scheduleFollowUpAt={getEffectiveFollowUpAt(item, supplementalDueByLeadId)}
          onPress={() => goToDetail(item.id)}
          onCityPress={handleCityFilter}
        />
      </View>
    ),
    [goToDetail, handleCityFilter, listTab, supplementalDueByLeadId]
  );

  const listFooter = useMemo(() => {
    if (!isFetchingNextPage) return null;
    return (
      <View style={styles.footerLoading}>
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }, [isFetchingNextPage]);

  const listEmpty = useMemo(() => {
    if (isLoading || (isFetching && leads.length === 0)) {
      return <LoadingSpinner />;
    }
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
  }, [canManageLeads, isFetching, isLoading, leads.length, listTab]);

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

        {filters.stage ? (
          <View style={styles.stageFilterBanner}>
            <View style={styles.stageFilterBannerText}>
              <Text style={styles.stageFilterBannerTitle}>
                Filtering: {STAGE_LABELS[filters.stage]}
              </Text>
              <Text style={styles.stageFilterBannerCount}>
                {stageCounts[filters.stage] ?? 0} lead
                {(stageCounts[filters.stage] ?? 0) === 1 ? "" : "s"}
              </Text>
            </View>
            <Pressable
              onPress={() => handleStageFilter(null)}
              style={({ pressed }) => [
                styles.stageFilterClearBtn,
                pressed && styles.stageFilterClearBtnPressed
              ]}
              accessibilityRole="button"
              accessibilityLabel="Clear stage filter"
            >
              <Text style={styles.stageFilterClearText}>Clear</Text>
            </Pressable>
          </View>
        ) : null}

        <LeadsFilterSheet
          visible={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          values={filters}
          onChange={setFilters}
          assigneeOptions={assigneeOptions}
          cityOptions={cityOptions}
        />

        {canManageLeads && bookingBannerItems.length > 0 ? (
          <BookingBlockedBanner
            items={bookingBannerItems}
            variant="clearHint"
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
          onEndReached={handleEndReached}
          onEndReachedThreshold={0.4}
          ListFooterComponent={listFooter}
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
  stageFilterBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing(2),
    marginHorizontal: theme.spacing(3),
    marginTop: theme.spacing(2),
    marginBottom: theme.spacing(1),
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2.5),
    borderRadius: 12,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight
  },
  stageFilterBannerText: {
    flex: 1,
    minWidth: 0
  },
  stageFilterBannerTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.primaryDark
  },
  stageFilterBannerCount: {
    marginTop: 2,
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary
  },
  stageFilterClearBtn: {
    borderRadius: 8,
    paddingHorizontal: theme.spacing(2.5),
    paddingVertical: theme.spacing(1.5),
    backgroundColor: theme.colors.primary
  },
  stageFilterClearBtnPressed: {
    opacity: 0.85
  },
  stageFilterClearText: {
    fontSize: 12,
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
  footerLoading: {
    paddingVertical: theme.spacing(3),
    alignItems: "center"
  },
  retryWrap: {
    paddingHorizontal: theme.spacing(5),
    paddingBottom: theme.spacing(6)
  }
});
