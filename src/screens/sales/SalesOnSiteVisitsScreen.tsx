import React, { useMemo, useState } from "react";
import { Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { listSalesVisits } from "@api/salesApi";
import { getApiErrorMessage } from "@api/client";
import { AppDatePicker } from "@components/ui/AppDatePicker";
import { EmptyState } from "@components/ui/EmptyState";
import { ErrorState } from "@components/ui/ErrorState";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ScreenFlatList } from "@components/ui/ScreenFlatList";
import { FilterSelectField } from "@components/ui/FilterSelectField";
import { ListFilterButton } from "@components/ui/ListFilterButton";
import { ListFilterSheet } from "@components/ui/ListFilterSheet";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { SalesVisitListItem } from "@components/sales/SalesVisitListItem";
import { useAppTheme } from "@hooks/useAppTheme";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import type { SalesVisit } from "@types/domain";
import { dayRangeIso } from "@utils/salesMeetingVisit";

type StatusFilter = "all" | "in_meeting" | "completed_on_site";

function addDays(day: Date, delta: number): Date {
  const next = new Date(day);
  next.setDate(next.getDate() + delta);
  next.setHours(12, 0, 0, 0);
  return next;
}

function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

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
  const { theme } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: active ? theme.colors.primaryLight : theme.colors.chipInactiveBg,
          borderColor: active ? `${theme.colors.primary}66` : theme.colors.border
        }
      ]}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
    >
      <Text
        style={[
          styles.chipCount,
          { color: active ? theme.colors.primaryDark : theme.colors.text }
        ]}
      >
        {count}
      </Text>
      <Text
        style={[
          styles.chipLabel,
          { color: active ? theme.colors.primaryDark : theme.colors.textSecondary }
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export const SalesOnSiteVisitsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { theme } = useAppTheme();
  const { canViewSalesVisits } = usePermissions();
  const [day, setDay] = useState(() => {
    const now = new Date();
    now.setHours(12, 0, 0, 0);
    return now;
  });
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [draftStatus, setDraftStatus] = useState<StatusFilter>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const range = useMemo(() => dayRangeIso(day), [day]);
  const today = useMemo(() => {
    const now = new Date();
    now.setHours(12, 0, 0, 0);
    return now;
  }, []);

  const { data, isLoading, isRefetching, isError, error, refetch } = useQuery({
    queryKey: ["sales-visits", range.from, range.to],
    queryFn: () => listSalesVisits(range),
    enabled: canViewSalesVisits
  });

  const visits = data?.visits ?? [];
  const completedCount = data?.onSiteCompletedCount ?? 0;
  const inMeetingCount = data?.inMeetingCount ?? 0;
  const visibleVisits = useMemo(() => {
    if (statusFilter === "all") return visits;
    return visits.filter(v => v.visitStatus === statusFilter);
  }, [statusFilter, visits]);

  if (!canViewSalesVisits) {
    return (
      <ScreenLayout>
        <EmptyState
          title="No access"
          message="You need Sales leads or follow-up access to open on-site visits."
        />
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout>
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <ScreenHeader
          title="On-site visits"
          subtitle={`${visits.length} visit${visits.length === 1 ? "" : "s"} this day`}
          icon="map-outline"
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
          title="Filter visits"
          onClose={() => setFiltersOpen(false)}
          onApply={() => {
            setStatusFilter(draftStatus);
            setFiltersOpen(false);
          }}
          onClear={() => setDraftStatus("all")}
        >
          <FilterSelectField
            label="Status"
            allLabel="All visits"
            options={[
              { id: "in_meeting", label: "In meeting" },
              { id: "completed_on_site", label: "Completed" }
            ]}
            value={draftStatus === "all" ? null : draftStatus}
            onChange={id => setDraftStatus((id as StatusFilter | null) ?? "all")}
          />
        </ListFilterSheet>

        <View style={styles.dayBar}>
          <Pressable
            onPress={() => setDay(d => addDays(d, -1))}
            accessibilityRole="button"
            accessibilityLabel="Previous day"
            style={({ pressed }) => [
              styles.dayNav,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border
              },
              pressed && styles.pressed
            ]}
          >
            <Ionicons name="chevron-back" size={20} color={theme.colors.text} />
          </Pressable>
          <View style={styles.dayPicker}>
            <AppDatePicker label="Day" value={day} onChange={setDay} stacked />
          </View>
          <Pressable
            onPress={() => setDay(d => addDays(d, 1))}
            accessibilityRole="button"
            accessibilityLabel="Next day"
            style={({ pressed }) => [
              styles.dayNav,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border
              },
              pressed && styles.pressed
            ]}
          >
            <Ionicons name="chevron-forward" size={20} color={theme.colors.text} />
          </Pressable>
        </View>

        {!isSameCalendarDay(day, today) ? (
          <Pressable
            onPress={() => setDay(today)}
            style={styles.todayBtn}
            accessibilityRole="button"
            accessibilityLabel="Jump to today"
          >
            <Text style={[styles.todayText, { color: theme.colors.primary }]}>Jump to today</Text>
          </Pressable>
        ) : null}

        <View style={styles.summaryRow}>
          <SummaryChip
            label="All"
            count={visits.length}
            active={statusFilter === "all"}
            onPress={() => setStatusFilter("all")}
          />
          <SummaryChip
            label="In meeting"
            count={inMeetingCount}
            active={statusFilter === "in_meeting"}
            onPress={() => setStatusFilter("in_meeting")}
          />
          <SummaryChip
            label="Completed"
            count={completedCount}
            active={statusFilter === "completed_on_site"}
            onPress={() => setStatusFilter("completed_on_site")}
          />
        </View>

        {isLoading && visits.length === 0 ? (
          <LoadingSpinner />
        ) : isError && visits.length === 0 ? (
          <ErrorState
            message={getApiErrorMessage(error, "Could not load visits.")}
            onRetry={() => void refetch()}
          />
        ) : (
          <ScreenFlatList
            data={visibleVisits}
            keyExtractor={(item: SalesVisit) => item.id}
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={isRefetching}
                onRefresh={() => void refetch()}
                tintColor={theme.colors.primary}
              />
            }
            renderItem={({ item }) => (
              <SalesVisitListItem
                visit={item}
                onPress={() => navigation.navigate("SalesVisitDetail", { visitId: item.id })}
              />
            )}
            ListEmptyComponent={
              <EmptyState
                title={statusFilter === "all" ? "No visits this day" : "No visits in this filter"}
                message={
                  statusFilter === "all"
                    ? "In-person meetings that were started on this date will appear here."
                    : "Try All, or pick another day."
                }
              />
            }
          />
        )}
      </View>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  dayBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12
  },
  dayNav: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth
  },
  dayPicker: {
    flex: 1
  },
  pressed: {
    opacity: 0.85
  },
  todayBtn: {
    alignSelf: "flex-end",
    paddingHorizontal: 16,
    paddingTop: 6
  },
  todayText: {
    fontSize: 13,
    fontWeight: "700"
  },
  summaryRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4
  },
  chip: {
    minWidth: 88,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1
  },
  chipCount: {
    fontSize: 16,
    fontWeight: "800"
  },
  chipLabel: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: "600"
  },
  list: {
    paddingHorizontal: 16,
    paddingTop: 12,
    flexGrow: 1
  }
});
