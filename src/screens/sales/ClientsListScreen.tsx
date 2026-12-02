import React, { useEffect, useMemo, useState } from "react";
import {
  Pressable,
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
import { listClients, type ClientsListSummary } from "@api/clientsApi";
import { getBookingStatus } from "@api/salesApi";
import { getApiErrorMessage } from "@api/client";
import { ClientListItem } from "@components/clients/ClientListItem";
import { EmptyState } from "@components/ui/EmptyState";
import { ErrorState } from "@components/ui/ErrorState";
import { FloatingActionButton } from "@components/ui/FloatingActionButton";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ScreenFlatList } from "@components/ui/ScreenFlatList";
import { FilterSelectField } from "@components/ui/FilterSelectField";
import { ListFilterButton } from "@components/ui/ListFilterButton";
import { ListFilterSheet } from "@components/ui/ListFilterSheet";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { BookingBlockedBanner } from "@components/sales/BookingBlockedBanner";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { CLIENT_STATUSES, type ClientStatus } from "@constants/clientStatus";
import { usePermissions } from "@hooks/usePermissions";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import type { RootStackParamList } from "@navigation/routes";
import { theme } from "@theme/theme";
import { normalizeBookingStatus } from "@utils/bookingStatusUtils";

type StatusFilter = "all" | ClientStatus;

function SummaryChip({
  label,
  count,
  active,
  onPress
}: {
  label: string;
  count: number;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.summaryChip, active && styles.summaryChipActive]}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      <Text style={[styles.summaryCount, active && styles.summaryCountActive]}>{count}</Text>
      <Text style={[styles.summaryLabel, active && styles.summaryLabelActive]}>{label}</Text>
    </Pressable>
  );
}

function summaryCount(summary: ClientsListSummary | undefined, key: StatusFilter): number {
  if (!summary) return 0;
  if (key === "all") return summary.total;
  if (key === "Draft") return summary.draft;
  if (key === "Active") return summary.active;
  if (key === "Inactive") return summary.inactive;
  return summary.onHold;
}

export const ClientsListScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { canViewClients, canCreateClients, canViewLeads } = usePermissions();
  const { fabBottom } = useLayoutInsets();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [draftStatus, setDraftStatus] = useState<StatusFilter>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const { data, isLoading, isRefetching, isError, error, refetch } = useQuery({
    queryKey: ["clients", debouncedSearch, statusFilter],
    queryFn: () =>
      listClients({
        search: debouncedSearch || undefined,
        status: statusFilter === "all" ? undefined : statusFilter,
        limit: 50
      }),
    enabled: canViewClients
  });

  const { data: bookingStatus } = useQuery({
    queryKey: ["sales-leads-booking-status"],
    queryFn: getBookingStatus,
    enabled: canViewLeads
  });

  const clients = data?.clients ?? [];
  const summary = data?.summary;
  const totalLabel = useMemo(() => {
    const n = data?.total ?? clients.length;
    return `${n} client${n === 1 ? "" : "s"}`;
  }, [clients.length, data?.total]);

  const bookingBannerItems = useMemo(() => {
    if (!bookingStatus) return [];
    return normalizeBookingStatus(bookingStatus, new Map()).actionableItems;
  }, [bookingStatus]);

  const overdueListHeader = useMemo(() => {
    if (!canViewLeads || bookingBannerItems.length === 0) return null;
    return (
      <BookingBlockedBanner
        items={bookingBannerItems}
        variant="clearHint"
        embedded
        onOpenLead={leadId => navigation.navigate("LeadDetail", { leadId })}
        onOpenClient={clientId => navigation.navigate("ClientDetail", { clientId })}
      />
    );
  }, [bookingBannerItems, canViewLeads, navigation]);

  if (!canViewClients) {
    return (
      <ScreenLayout>
        <EmptyState title="No access" message="You need clients.view permission." />
      </ScreenLayout>
    );
  }

  if (isLoading && clients.length === 0) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  if (isError && clients.length === 0) {
    return (
      <ScreenLayout>
        <ErrorState
          message={getApiErrorMessage(error, "Could not load clients.")}
          onRetry={() => void refetch()}
        />
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout>
      <View style={styles.container}>
        <ScreenHeader
          title="Clients"
          subtitle={`${totalLabel} · assigned to you or created by you`}
          icon="business-outline"
          right={
            <ListFilterButton
              activeCount={statusFilter === "all" ? 0 : 1}
              onPress={() => {
                setDraftStatus(statusFilter);
                setFiltersOpen(true);
              }}
            />
          }
        />
        <ListFilterSheet
          visible={filtersOpen}
          title="Filter clients"
          onClose={() => setFiltersOpen(false)}
          onApply={() => {
            setStatusFilter(draftStatus);
            setFiltersOpen(false);
          }}
          onClear={() => setDraftStatus("all")}
        >
          <FilterSelectField
            label="Status"
            allLabel="All statuses"
            options={CLIENT_STATUSES.map(status => ({ id: status, label: status }))}
            value={draftStatus === "all" ? null : draftStatus}
            onChange={id => setDraftStatus((id as StatusFilter | null) ?? "all")}
          />
        </ListFilterSheet>

        <View style={styles.searchRow}>
          <Ionicons name="search" size={18} color={theme.colors.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search company, contact, email, code…"
            placeholderTextColor={theme.colors.textSecondary}
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            autoCapitalize="none"
            clearButtonMode="while-editing"
          />
          {search ? (
            <Pressable onPress={() => setSearch("")} hitSlop={8} accessibilityLabel="Clear search">
              <Ionicons name="close-circle" size={18} color={theme.colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.summaryRow}>
          <SummaryChip
            label="All"
            count={summaryCount(summary, "all")}
            active={statusFilter === "all"}
            onPress={() => setStatusFilter("all")}
          />
          {CLIENT_STATUSES.map(status => (
            <SummaryChip
              key={status}
              label={status}
              count={summaryCount(summary, status)}
              active={statusFilter === status}
              onPress={() => setStatusFilter(status)}
            />
          ))}
        </View>

        <ScreenFlatList
          data={clients}
          keyExtractor={item => item.id}
          hasFab={canCreateClients}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => void refetch()}
              tintColor={theme.colors.primary}
            />
          }
          renderItem={({ item }) => (
            <ClientListItem
              client={item}
              onPress={() => navigation.navigate("ClientDetail", { clientId: item.id })}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              title={debouncedSearch || statusFilter !== "all" ? "No matching clients" : "No clients yet"}
              message={
                debouncedSearch || statusFilter !== "all"
                  ? "Try another search or status filter."
                  : canCreateClients
                    ? "Tap + to add your first client."
                    : "Ask an admin to assign clients to you, or request clients.create."
              }
            />
          }
          ListHeaderComponent={overdueListHeader}
        />
      </View>

      {canCreateClients ? (
        <FloatingActionButton
          label="New client"
          icon="add"
          iconOnly
          bottom={fabBottom}
          onPress={() => navigation.navigate("CreateClient")}
        />
      ) : null}
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(2),
    marginHorizontal: theme.spacing(3),
    marginTop: theme.spacing(2),
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2.5),
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.border,
    ...theme.shadow.card
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: theme.colors.text,
    paddingVertical: 0
  },
  summaryRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing(1.5),
    paddingHorizontal: theme.spacing(3),
    paddingTop: theme.spacing(2),
    paddingBottom: theme.spacing(1)
  },
  summaryChip: {
    minWidth: 64,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: theme.colors.chipInactiveBg,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  summaryChipActive: {
    backgroundColor: theme.colors.primaryLight,
    borderColor: `${theme.colors.primary}66`
  },
  summaryCount: {
    fontSize: 15,
    fontWeight: "800",
    color: theme.colors.text
  },
  summaryCountActive: {
    color: theme.colors.primaryDark
  },
  summaryLabel: {
    marginTop: 2,
    fontSize: 10,
    fontWeight: "600",
    color: theme.colors.textSecondary
  },
  summaryLabelActive: {
    color: theme.colors.primaryDark
  },
  list: {
    paddingHorizontal: theme.spacing(3),
    paddingTop: theme.spacing(2),
    flexGrow: 1
  }
});
