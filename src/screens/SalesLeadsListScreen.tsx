import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { LeadListItem } from "@components/sales/LeadListItem";
import { FilterBar } from "@components/FilterBar";
import { EmptyState } from "@components/ui/EmptyState";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { FloatingActionButton } from "@components/ui/FloatingActionButton";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { getApiErrorMessage } from "@api/client";
import { getLeadsKanban, getSalesUserPicker } from "@api/salesApi";
import { AppButton } from "@components/ui/AppButton";
import { getApiBaseUrl } from "@config/env";
import { LEAD_TYPES } from "@config/salesLeadTypes";
import { STAGE_LABELS, SPANCO_STAGES } from "@config/salesSpanco";
import { usePermissions } from "@hooks/usePermissions";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import type { RootStackParamList } from "@navigation/routes";
import type { LeadType, SalesLead } from "@types/domain";
import { theme } from "@theme/theme";

const STAGE_OPTIONS = SPANCO_STAGES.map(stage => ({
  id: stage,
  label: STAGE_LABELS[stage]
}));

const LEAD_TYPE_OPTIONS = LEAD_TYPES.map(type => ({
  id: type.code,
  label: type.label
}));

export const SalesLeadsListScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { canViewLeads, canManageLeads } = usePermissions();
  const { fabBottom, listBottomPadding } = useLayoutInsets();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<string | null>(null);
  const [leadTypeFilter, setLeadTypeFilter] = useState<LeadType | null>(null);
  const [assigneeFilter, setAssigneeFilter] = useState<string | null>(null);

  const { data: assigneeOptions = [] } = useQuery({
    queryKey: ["sales-user-picker"],
    queryFn: getSalesUserPicker,
    enabled: canViewLeads
  });

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const goToCreate = useCallback(() => {
    navigation.navigate("CreateLead");
  }, [navigation]);

  const {
    data,
    isLoading,
    isRefetching,
    refetch,
    error
  } = useQuery({
    queryKey: ["sales-leads", debouncedQuery, leadTypeFilter, assigneeFilter],
    queryFn: () =>
      getLeadsKanban({
        query: debouncedQuery,
        leadType: leadTypeFilter ?? undefined,
        assignedUserId: assigneeFilter ?? undefined
      }),
    enabled: canViewLeads,
    retry: 1
  });

  const leads = useMemo(() => {
    const all = data?.allLeads ?? [];
    if (!stageFilter) return all;
    return all.filter(lead => lead.stage === stageFilter);
  }, [data?.allLeads, stageFilter]);

  const openCount = data?.allLeads.length ?? 0;
  const negotiationCount =
    data?.allLeads.filter(l => l.stage === "NEGOTIATION" || l.stage === "CLOSURE").length ?? 0;

  const goToDetail = useCallback(
    (leadId: string) => {
      navigation.navigate("LeadDetail", { leadId });
    },
    [navigation]
  );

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

  if (isLoading && (data?.allLeads == null || data.allLeads.length === 0)) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  if (error) {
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

  const renderItem = ({ item }: { item: SalesLead }) => (
    <View style={styles.item}>
      <LeadListItem lead={item} onPress={() => goToDetail(item.id)} />
    </View>
  );

  return (
    <ScreenLayout>
      <View style={styles.container}>
      <ScreenHeader
        title="SPANCO Pipeline"
        subtitle={`${openCount} open lead${openCount === 1 ? "" : "s"} · ${negotiationCount} in negotiation/close`}
        icon="trending-up-outline"
      >
        <View style={styles.statsRow}>
          <View style={styles.statChip}>
            <Text style={styles.statValue}>{openCount}</Text>
            <Text style={styles.statLabel}>Open</Text>
          </View>
          <View style={styles.statChip}>
            <Text style={styles.statValue}>{data?.byStage.SUSPECT?.length ?? 0}</Text>
            <Text style={styles.statLabel}>Suspect</Text>
          </View>
          <View style={styles.statChip}>
            <Text style={styles.statValue}>{data?.byStage.APPROACH?.length ?? 0}</Text>
            <Text style={styles.statLabel}>Approach</Text>
          </View>
          <View style={styles.statChip}>
            <Text style={styles.statValue}>{negotiationCount}</Text>
            <Text style={styles.statLabel}>Close path</Text>
          </View>
        </View>
      </ScreenHeader>

      <View style={styles.searchRow}>
        <Ionicons name="search" size={18} color={theme.colors.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search company, contact, phone..."
          placeholderTextColor={theme.colors.textSecondary}
          value={query}
          onChangeText={setQuery}
        />
      </View>

      <View style={styles.filterWrap}>
        <FilterBar
          label="Assignee"
          options={assigneeOptions.map(u => ({ id: u.id, label: u.name }))}
          selectedId={assigneeFilter}
          onSelect={setAssigneeFilter}
        />
        <FilterBar
          label="Lead type"
          options={LEAD_TYPE_OPTIONS}
          selectedId={leadTypeFilter}
          onSelect={id => setLeadTypeFilter(id as LeadType | null)}
        />
        <FilterBar
          label="Filter by stage"
          options={STAGE_OPTIONS}
          selectedId={stageFilter}
          onSelect={setStageFilter}
        />
      </View>

      <FlatList
        data={leads}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={
          leads.length === 0
            ? [styles.emptyList, { paddingBottom: listBottomPadding }]
            : [styles.list, { paddingBottom: listBottomPadding }]
        }
        refreshControl={
          <RefreshControl
            refreshing={isRefetching && leads.length > 0}
            onRefresh={() => void refetch()}
            tintColor={theme.colors.primary}
          />
        }
        ListEmptyComponent={
          <EmptyState
            title="No leads yet"
            message={
              canManageLeads
                ? "Tap + New lead to add your first prospect."
                : "Adjust filters or check back later."
            }
          />
        }
      />

      {canManageLeads ? (
        <FloatingActionButton label="New lead" onPress={goToCreate} icon="add" bottom={fabBottom} />
      ) : null}
      </View>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  statsRow: {
    flexDirection: "row",
    gap: theme.spacing(2),
    marginTop: theme.spacing(3)
  },
  statChip: {
    flex: 1,
    backgroundColor: theme.colors.background,
    borderRadius: 12,
    paddingVertical: theme.spacing(2),
    paddingHorizontal: theme.spacing(2),
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "center"
  },
  statValue: {
    fontSize: 18,
    fontWeight: "800",
    color: theme.colors.primaryDark
  },
  statLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: theme.colors.textSecondary,
    marginTop: 2,
    textTransform: "uppercase",
    letterSpacing: 0.3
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
  filterWrap: {
    paddingHorizontal: theme.spacing(3),
    paddingTop: theme.spacing(1)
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
  },
  retryWrap: {
    paddingHorizontal: theme.spacing(5),
    paddingBottom: theme.spacing(6)
  }
});
