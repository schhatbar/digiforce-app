import React, { useCallback, useMemo, useState } from "react";
import { Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getApiErrorMessage } from "@api/client";
import {
  getBookedMeetingDashboard,
  getSalesUserPicker,
  type ActivityTypeCounts,
  type BookedMeetingRow
} from "@api/salesApi";
import { AppCard } from "@components/ui/AppCard";
import { AppDatePicker } from "@components/ui/AppDatePicker";
import { ErrorState } from "@components/ui/ErrorState";
import { ActivityRowsSheet, type ActivityDrill } from "@components/sales/ActivityRowsSheet";
import { FilterSearchSelectField } from "@components/ui/FilterSearchSelectField";
import { FilterSelectField } from "@components/ui/FilterSelectField";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ListFilterButton } from "@components/ui/ListFilterButton";
import { ListFilterSheet } from "@components/ui/ListFilterSheet";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { FOLLOW_UP_TYPES } from "@config/salesSpanco";
import { formatMeetingPurpose, MEETING_PURPOSES } from "@constants/salesMeetingPurpose";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import { formatDateIso, formatDateTimeDisplay } from "@utils/dateFormat";
import { theme } from "@theme/theme";

const TYPE_LABEL: Record<string, string> = {
  call: "Call",
  meeting: "Meeting update",
  online_meeting: "Online meeting update",
  other: "General",
  feedback: "Feedback",
  tbro: "Follow-up"
};

const TYPE_ROWS: Array<{ key: keyof ActivityTypeCounts; label: string }> = [
  { key: "call", label: "Calls" },
  { key: "meeting", label: "Meeting updates" },
  { key: "online_meeting", label: "Online meeting updates" },
  { key: "other", label: "Other" },
  { key: "feedback", label: "Feedback" }
];

const MEETING_WRITEUP_KEYS = new Set(["meeting", "online_meeting"]);

const PURPOSE_ROWS = MEETING_PURPOSES.map(row => ({
  key: row.value,
  label: `${row.label} follow-ups`
}));

const TYPE_FILTER_OPTIONS = [
  ...FOLLOW_UP_TYPES.map(t => ({ id: t.value, label: t.label })),
  { id: "feedback", label: "Feedback" }
];

function toYmd(d: Date) {
  return formatDateIso(d);
}

function addDaysLocal(ymd: string, days: number) {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(y, m - 1, d + days);
  return toYmd(dt);
}

function dateFromYmd(ymd: string) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

function defaultLast30() {
  const today = toYmd(new Date());
  return { from: addDaysLocal(today, -29), to: today };
}

function Stat({ label, value, onPress }: { label: string; value: number; onPress?: () => void }) {
  const body = (
    <>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </>
  );
  const card = <AppCard>{body}</AppCard>;
  if (!onPress) return <View style={styles.stat}>{card}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.stat}>
      {card}
    </Pressable>
  );
}

/** Bookings are Meeting / Online meeting rows; any other type filter hides every booking section. */
const BOOKING_TYPES = new Set(["meeting", "online_meeting"]);

function TypeBlock({
  title,
  description,
  counts,
  onlyType,
  omitKeys,
  rows: rowSource = TYPE_ROWS,
  onRowPress
}: {
  title: string;
  description: string;
  counts: Record<string, number>;
  onlyType?: string | null;
  omitKeys?: Set<string>;
  rows?: Array<{ key: string; label: string }>;
  onRowPress?: (key: string) => void;
}) {
  const rows = rowSource.filter(
    row => (!onlyType || row.key === onlyType) && (!omitKeys || !omitKeys.has(row.key))
  );
  const total = onlyType ? rows.reduce((acc, row) => acc + (counts[row.key] ?? 0), 0) : counts.total ?? 0;
  const only = rows.length === 1 ? rows[0] : null;
  return (
    <AppCard style={styles.panel}>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.cardHint}>{description}</Text>
      {only && onRowPress ? (
        <Pressable onPress={() => onRowPress(only.key)} accessibilityRole="button">
          <Text style={styles.total}>{total}</Text>
        </Pressable>
      ) : (
        <Text style={styles.total}>{total}</Text>
      )}
      {rows.map(row => {
        const line = (
          <>
            <Text style={styles.typeLabel}>{row.label}</Text>
            <Text style={styles.typeValue}>{counts[row.key] ?? 0}</Text>
          </>
        );
        return onRowPress ? (
          <Pressable key={row.key} onPress={() => onRowPress(row.key)} style={styles.typeRow} accessibilityRole="button">
            {line}
          </Pressable>
        ) : (
          <View key={row.key} style={styles.typeRow}>
            {line}
          </View>
        );
      })}
    </AppCard>
  );
}

function PartyLinks({
  row,
  onOpenClient,
  onOpenLead
}: {
  row: BookedMeetingRow;
  onOpenClient?: (clientId: string) => void;
  onOpenLead?: (leadId: string) => void;
}) {
  return (
    <View style={styles.linkRow}>
      {row.clientId && onOpenClient ? (
        <Pressable onPress={() => onOpenClient(row.clientId!)} accessibilityRole="link">
          <Text style={styles.link}>Open client</Text>
        </Pressable>
      ) : null}
      {row.leadId && onOpenLead ? (
        <Pressable onPress={() => onOpenLead(row.leadId!)} accessibilityRole="link">
          <Text style={styles.link}>Open lead</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function MeetingLine({
  row,
  when,
  onOpenClient,
  onOpenLead
}: {
  row: BookedMeetingRow;
  when?: string | null;
  onOpenClient?: (clientId: string) => void;
  onOpenLead?: (leadId: string) => void;
}) {
  return (
    <View style={styles.meetingRow}>
      <Text style={styles.company}>{row.companyName}</Text>
      <Text style={styles.meta}>
        {formatMeetingPurpose(row.meetingPurpose) || TYPE_LABEL[row.type || ""] || "Follow-up"}
        {row.assigneeName ? ` · ${row.assigneeName}` : ""}
      </Text>
      <Text style={styles.when}>{when ? formatDateTimeDisplay(when) : "—"}</Text>
      <PartyLinks row={row} onOpenClient={onOpenClient} onOpenLead={onOpenLead} />
    </View>
  );
}

export const BookedMeetingDashboardScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { canViewClients, canViewLeads } = usePermissions();
  const defaults = useMemo(() => defaultLast30(), []);
  const [from, setFrom] = useState(defaults.from);
  const [to, setTo] = useState(defaults.to);
  const [assignedUserId, setAssignedUserId] = useState<string | null>(null);
  const [followUpType, setFollowUpType] = useState<string | null>(null);
  const [drill, setDrill] = useState<ActivityDrill | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [draftFrom, setDraftFrom] = useState(defaults.from);
  const [draftTo, setDraftTo] = useState(defaults.to);
  const [draftPerson, setDraftPerson] = useState<string | null>(null);
  const [draftType, setDraftType] = useState<string | null>(null);

  const filterParams = useMemo(
    () => ({
      from,
      to,
      assignedUserId: assignedUserId || undefined,
      types: followUpType || undefined
    }),
    [from, to, assignedUserId, followUpType]
  );

  const openClient = useCallback(
    (clientId: string) => {
      navigation.navigate("ClientDetail", { clientId });
    },
    [navigation]
  );
  const openLead = useCallback(
    (leadId: string) => {
      navigation.navigate("LeadDetail", { leadId });
    },
    [navigation]
  );

  const { data: people = [] } = useQuery({
    queryKey: ["sales-user-picker", "booked-meeting-dashboard"],
    queryFn: () => getSalesUserPicker({ salesOnly: true })
  });

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ["booked-meeting-dashboard", filterParams],
    queryFn: () => getBookedMeetingDashboard(filterParams),
    placeholderData: keepPreviousData
  });

  const peopleOptions = useMemo(() => {
    const map = new Map<string, string>();
    people.forEach(u => map.set(u.id, u.name));
    (data?.charts?.byPerson ?? []).forEach(p => {
      if (p.userId && !map.has(p.userId)) map.set(p.userId, p.name || "Unknown");
    });
    return [...map.entries()]
      .map(([id, label]) => ({ id, label }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [people, data?.charts?.byPerson]);

  const openFilters = () => {
    setDraftFrom(from);
    setDraftTo(to);
    setDraftPerson(assignedUserId);
    setDraftType(followUpType);
    setFiltersOpen(true);
  };
  const activeFilterCount =
    (assignedUserId ? 1 : 0) +
    (followUpType ? 1 : 0) +
    (from !== defaults.from || to !== defaults.to ? 1 : 0);

  const header = (
    <ScreenHeader
      title="Booked meeting activity"
      subtitle="Sales"
      icon="calendar-outline"
      right={<ListFilterButton activeCount={activeFilterCount} onPress={openFilters} />}
    />
  );

  const filterSheet = (
    <ListFilterSheet
      visible={filtersOpen}
      title="Filter activity"
      onClose={() => setFiltersOpen(false)}
      onApply={() => {
        setFrom(draftFrom);
        setTo(draftTo);
        setAssignedUserId(draftPerson);
        setFollowUpType(draftType);
        setFiltersOpen(false);
      }}
      onClear={() => {
        setDraftFrom(defaults.from);
        setDraftTo(defaults.to);
        setDraftPerson(null);
        setDraftType(null);
      }}
    >
      <Text style={styles.filterLabel}>Date range</Text>
      <View style={styles.dateRow}>
        <View style={styles.dateCell}>
          <AppDatePicker
            label="From"
            value={dateFromYmd(draftFrom)}
            maximumDate={dateFromYmd(draftTo)}
            onChange={next => setDraftFrom(toYmd(next))}
            stacked
          />
        </View>
        <View style={styles.dateCell}>
          <AppDatePicker
            label="To"
            value={dateFromYmd(draftTo)}
            minimumDate={dateFromYmd(draftFrom)}
            onChange={next => setDraftTo(toYmd(next))}
            stacked
          />
        </View>
      </View>
      <FilterSearchSelectField
        label="Person"
        allLabel="All people"
        searchPlaceholder="Search salesperson…"
        allowFreeText={false}
        options={peopleOptions}
        value={draftPerson}
        onChange={setDraftPerson}
      />
      <FilterSelectField
        label="Follow-up type"
        allLabel="All types"
        options={TYPE_FILTER_OPTIONS}
        value={draftType}
        onChange={setDraftType}
      />
    </ListFilterSheet>
  );

  if (isLoading && !data) {
    return (
      <ScreenLayout>
        {header}
        {filterSheet}
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  if (isError && !data) {
    return (
      <ScreenLayout>
        {header}
        {filterSheet}
        <ErrorState
          message={getApiErrorMessage(error, "Could not load booked meeting activity.")}
          onRetry={() => void refetch()}
        />
      </ScreenLayout>
    );
  }

  const booked = data?.bookedMeetings;
  const completedInRange = booked?.completedInRange ?? booked?.completedLast30 ?? 0;
  const recentCompleted = booked?.recentCompleted ?? [];
  // Filters govern every section: a type filter keeps only that type (bookings only for
  // Meeting / Online meeting); a person filter is already applied server-side.
  const bookingsVisible = !followUpType || BOOKING_TYPES.has(followUpType);
  const showOtherUpdates = !followUpType || !MEETING_WRITEUP_KEYS.has(followUpType);
  const typeLabel = followUpType ? TYPE_FILTER_OPTIONS.find(t => t.id === followUpType)?.label ?? "" : "";
  const selectedPerson = assignedUserId ? peopleOptions.find(p => p.id === assignedUserId)?.label : "";
  const openDrill = (key: string, opts: Omit<ActivityDrill, "kind" | "label">) => {
    if (key === "bookings") {
      setDrill({ kind: "bookings", label: "Booked meetings", ...opts, audience: "bookings" });
      return;
    }
    if (key === "tbro") {
      setDrill({
        kind: "tbro",
        label: opts.status === "done" ? "TBRO dates that have passed" : "Upcoming TBRO",
        ...opts,
        audience: "updates"
      });
      return;
    }
    const row = TYPE_ROWS.find(item => item.key === key);
    if (!row) return;
    const followUpAudience = MEETING_WRITEUP_KEYS.has(key) ? "onBookings" : opts.audience;
    setDrill({ kind: key, label: row.label, ...opts, audience: followUpAudience });
    setFollowUpType(key);
  };
  const openPurposeDrill = (purpose: string, opts: Omit<ActivityDrill, "kind" | "label" | "audience" | "purpose">) => {
    setDrill({
      ...opts,
      kind: "followups",
      label: `${formatMeetingPurpose(purpose) || purpose} follow-ups`,
      audience: "onBookings",
      purpose
    });
  };
  const emptyCounts: ActivityTypeCounts = {
    total: 0,
    call: 0,
    meeting: 0,
    online_meeting: 0,
    other: 0,
    feedback: 0,
    tbro: 0
  };
  const emptyPurposeCounts: Record<string, number> = {
    total: 0,
    renewal: 0,
    upsell: 0,
    wip: 0,
    feedback: 0
  };

  return (
    <ScreenLayout>
      {header}
      {filterSheet}
      <ActivityRowsSheet
        drill={drill}
        filters={{
          from,
          to,
          assignedUserId: assignedUserId || undefined,
          types: followUpType || undefined
        }}
        onClose={() => setDrill(null)}
        onOpenClient={
          canViewClients
            ? clientId => {
                setDrill(null);
                openClient(clientId);
              }
            : undefined
        }
        onOpenLead={
          canViewLeads
            ? leadId => {
                setDrill(null);
                openLead(leadId);
              }
            : undefined
        }
      />
      <ScreenScrollView
        refreshControl={
          <RefreshControl refreshing={isRefetching && !isLoading} onRefresh={() => void refetch()} />
        }
        contentContainerStyle={styles.content}
      >
        <Text style={styles.intro}>
          Open bookings are meetings whose time is still ahead. Done is only meetings you completed
          (GPS or marked complete). Creating a lead is not a meeting.
        </Text>

        {typeLabel || selectedPerson ? (
          <Text style={styles.scopeChip}>
            Showing only: {[selectedPerson, typeLabel].filter(Boolean).join(" · ")}
          </Text>
        ) : null}

        {bookingsVisible ? (
          <>
        <Text style={styles.section}>Booked meetings</Text>
        <View style={styles.grid}>
          <Stat label="Open bookings" value={booked?.open ?? 0} onPress={() => openDrill("bookings", { status: "pending", window: "open", audience: "bookings" })} />
          <Stat label="Due later today" value={booked?.dueToday ?? 0} onPress={() => openDrill("bookings", { status: "pending", window: "laterToday", audience: "bookings" })} />
          <Stat label="Done today" value={booked?.completedToday ?? 0} onPress={() => openDrill("bookings", { status: "done", window: "today", audience: "bookings" })} />
          <Stat label="Done in range" value={completedInRange} onPress={() => openDrill("bookings", { status: "done", window: "range", audience: "bookings" })} />
        </View>

        <View style={styles.panel}>
          <AppCard>
            <Text style={styles.cardTitle}>Open booked meetings</Text>
            {(booked?.upcoming ?? []).length === 0 ? (
              <Text style={styles.cardHint}>No open booked meetings.</Text>
            ) : (
              (booked?.upcoming ?? []).map(row => (
                <MeetingLine
                  key={row.id}
                  row={row}
                  when={row.dueAt}
                  onOpenClient={canViewClients ? openClient : undefined}
                  onOpenLead={canViewLeads ? openLead : undefined}
                />
              ))
            )}
          </AppCard>
        </View>

        <View style={styles.panel}>
          <AppCard>
            <Text style={styles.cardTitle}>Recent meetings</Text>
            <Text style={styles.cardHint}>
              Meetings in the selected dates that were completed (GPS or marked complete).
            </Text>
            {recentCompleted.length === 0 ? (
              <Text style={styles.cardHint}>No done meetings in this date range.</Text>
            ) : (
              recentCompleted.map(row => (
                <MeetingLine
                  key={row.id}
                  row={row}
                  when={row.completedAt || row.dueAt}
                  onOpenClient={canViewClients ? openClient : undefined}
                  onOpenLead={canViewLeads ? openLead : undefined}
                />
              ))
            )}
          </AppCard>
        </View>

        <Text style={styles.section}>Follow-ups on booked meetings</Text>
        <Text style={styles.intro}>
          Logs for a lead or client with an open booking or a done meeting in range. A Meeting or Online
          meeting log after Complete meeting is a follow-up, not another booked meeting. Upsell, Renewal, WIP,
          and Feedback counts are listed by purpose. An update is done once its date has passed.
        </Text>
        <TypeBlock
          title="Purpose today"
          description="Upsell, Renewal, WIP, and Feedback follow-ups logged today."
          counts={data?.followUpsOnBookings.purposeToday ?? emptyPurposeCounts}
          rows={PURPOSE_ROWS}
          onRowPress={key => openPurposeDrill(key, { status: "done", window: "today" })}
        />
        <TypeBlock
          title="Purpose in selected range"
          description={`Follow-ups by purpose in ${from} → ${to}.`}
          counts={data?.followUpsOnBookings.purposeInRange ?? data?.followUpsOnBookings.purposeLast30 ?? emptyPurposeCounts}
          rows={PURPOSE_ROWS}
          onRowPress={key => openPurposeDrill(key, { status: "done", window: "range" })}
        />
        <TypeBlock
          title="Done today by type"
          description="Updates on those bookings whose date has passed today."
          counts={data?.followUpsOnBookings.today ?? emptyCounts}
          onlyType={followUpType}
          onRowPress={key => openDrill(key, { status: "done", window: "today", audience: "onBookings" })}
        />
        <TypeBlock
          title="Done in selected range by type"
          description={`Updates on those bookings whose date falls in ${from} → ${to} and has passed.`}
          counts={data?.followUpsOnBookings.last30 ?? emptyCounts}
          onlyType={followUpType}
          onRowPress={key => openDrill(key, { status: "done", window: "range", audience: "onBookings" })}
        />
        <RecentPartyList
          title="Recent follow-ups"
          empty="No follow-ups on those bookings in the selected range."
          rows={data?.followUpsOnBookings.recent ?? []}
          onOpenClient={canViewClients ? openClient : undefined}
          onOpenLead={canViewLeads ? openLead : undefined}
        />
          </>
        ) : (
          <>
            <Text style={styles.section}>{typeLabel} at a glance</Text>
            <View style={styles.grid}>
              <Stat
                label={`${typeLabel} today`}
                value={data?.activityDone?.today?.total ?? 0}
                onPress={() => openDrill(followUpType || "call", { status: "done", window: "today", audience: "updates" })}
              />
              <Stat
                label={`${typeLabel} in range`}
                value={data?.activityDone?.last30?.total ?? 0}
                onPress={() => openDrill(followUpType || "call", { status: "done", window: "range", audience: "updates" })}
              />
            </View>
          </>
        )}

        <Text style={styles.section}>Upcoming TBRO</Text>
        <Text style={styles.intro}>
          TBRO is the next reach-out date on a follow-up you already logged — for example a Call today, to
          call that client again on a future date. It is not a follow-up type.
        </Text>
        <View style={styles.grid}>
          <Stat
            label="Still ahead"
            value={data?.tbroFollowUps?.upcoming ?? 0}
            onPress={() => openDrill("tbro", { status: "pending", window: "open", audience: "updates" })}
          />
          <Stat
            label="Due later today"
            value={data?.tbroFollowUps?.dueToday ?? 0}
            onPress={() => openDrill("tbro", { status: "pending", window: "laterToday", audience: "updates" })}
          />
          <Stat
            label="TBRO in range"
            value={data?.tbroFollowUps?.inRange ?? 0}
            onPress={() => openDrill("tbro", { status: "done", window: "range", audience: "updates" })}
          />
        </View>
        <View style={styles.panel}>
          <AppCard>
            <Text style={styles.cardTitle}>Next TBRO dates</Text>
            {(data?.tbroFollowUps?.upcomingRows ?? []).length === 0 ? (
              <Text style={styles.cardHint}>No upcoming TBRO dates.</Text>
            ) : (
              (data?.tbroFollowUps?.upcomingRows ?? []).map(row => (
                <MeetingLine
                  key={row.id}
                  row={row}
                  when={row.tbroAt}
                  onOpenClient={canViewClients ? openClient : undefined}
                  onOpenLead={canViewLeads ? openLead : undefined}
                />
              ))
            )}
          </AppCard>
        </View>

        {showOtherUpdates ? (
          <>
        <Text style={styles.section}>{typeLabel ? `${typeLabel} updates` : "Calls and other updates"}</Text>
        <Text style={styles.intro}>
          {typeLabel ? `Every ${typeLabel.toLowerCase()} update` : "Every logged activity"}, including people
          with no open booking. These are not booked meetings. Meeting and online meeting write-ups stay
          under Follow-ups on booked meetings. There is no complete status, so an update is done when its
          date has passed.
        </Text>
        <TypeBlock
          title="Done today"
          description="Updates whose date has passed today."
          counts={data?.activityDone.today ?? emptyCounts}
          onlyType={followUpType}
          omitKeys={MEETING_WRITEUP_KEYS}
          onRowPress={key => openDrill(key, { status: "done", window: "today", audience: "updates" })}
        />
        <TypeBlock
          title="Done in selected range"
          description={`Updates whose date falls in ${from} → ${to} and has passed.`}
          counts={data?.activityDone.last30 ?? emptyCounts}
          onlyType={followUpType}
          omitKeys={MEETING_WRITEUP_KEYS}
          onRowPress={key => openDrill(key, { status: "done", window: "range", audience: "updates" })}
        />
        <RecentPartyList
          title={typeLabel ? `Recent ${typeLabel.toLowerCase()} updates` : "Recent calls and updates"}
          empty={
            typeLabel
              ? `No ${typeLabel.toLowerCase()} updates in the selected range.`
              : "No calls or other updates in the selected range."
          }
          rows={data?.activityDone.recent ?? []}
          onOpenClient={canViewClients ? openClient : undefined}
          onOpenLead={canViewLeads ? openLead : undefined}
        />
          </>
        ) : null}
      </ScreenScrollView>
    </ScreenLayout>
  );
};

function RecentPartyList({
  title,
  empty,
  rows,
  onOpenClient,
  onOpenLead
}: {
  title: string;
  empty: string;
  rows: BookedMeetingRow[];
  onOpenClient?: (clientId: string) => void;
  onOpenLead?: (leadId: string) => void;
}) {
  return (
    <View style={styles.panel}>
      <AppCard>
        <Text style={styles.cardTitle}>{title}</Text>
        {rows.length === 0 ? (
          <Text style={styles.cardHint}>{empty}</Text>
        ) : (
          rows.map(row => (
            <View key={row.id} style={styles.meetingRow}>
              <Text style={styles.company}>{row.companyName}</Text>
              <Text style={styles.meta}>
                {TYPE_LABEL[row.type || ""] || "Update"}
                {row.assigneeName ? ` · ${row.assigneeName}` : ""}
                {row.createdAt ? ` · ${formatDateTimeDisplay(row.createdAt)}` : ""}
                {row.tbroAt ? ` · TBRO ${formatDateTimeDisplay(row.tbroAt)}` : ""}
              </Text>
              <PartyLinks row={row} onOpenClient={onOpenClient} onOpenLead={onOpenLead} />
            </View>
          ))
        )}
      </AppCard>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: theme.spacing(4), gap: theme.spacing(3) },
  panel: { marginHorizontal: theme.spacing(4) },
  filterHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: theme.spacing(2) },
  filterTitle: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    color: theme.colors.textSecondary
  },
  filterLabel: { marginTop: theme.spacing(2), marginBottom: theme.spacing(1), fontSize: 13, fontWeight: "600", color: theme.colors.text },
  dateRow: { flexDirection: "row", gap: theme.spacing(2) },
  dateCell: { flex: 1 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: theme.spacing(2) },
  chip: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(1.5),
    backgroundColor: theme.colors.surface
  },
  chipOn: { backgroundColor: theme.colors.text, borderColor: theme.colors.text },
  chipText: { fontSize: 12, fontWeight: "700", color: theme.colors.textSecondary },
  chipTextOn: { color: "#FFFFFF" },
  intro: {
    marginHorizontal: theme.spacing(4),
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.textSecondary
  },
  scopeChip: {
    alignSelf: "flex-start",
    marginHorizontal: theme.spacing(4),
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(1),
    borderRadius: 999,
    backgroundColor: "#eef2ff",
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: "600"
  },
  section: {
    marginHorizontal: theme.spacing(4),
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text
  },
  grid: {
    marginHorizontal: theme.spacing(4),
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing(2)
  },
  stat: { width: "47%", flexGrow: 1 },
  statLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.4,
    textTransform: "uppercase",
    color: theme.colors.textSecondary
  },
  statValue: { marginTop: 4, fontSize: 22, fontWeight: "800", color: theme.colors.text },
  cardTitle: { fontSize: 15, fontWeight: "700", color: theme.colors.text },
  cardHint: { marginTop: 4, fontSize: 12, lineHeight: 16, color: theme.colors.textSecondary },
  total: { marginTop: theme.spacing(2), fontSize: 28, fontWeight: "800", color: theme.colors.text },
  typeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: theme.spacing(2),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border
  },
  typeLabel: { fontSize: 14, color: theme.colors.text },
  typeValue: { fontSize: 14, fontWeight: "700", color: theme.colors.text },
  meetingRow: {
    paddingVertical: theme.spacing(2),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border
  },
  company: { fontSize: 14, fontWeight: "700", color: theme.colors.text },
  meta: { marginTop: 2, fontSize: 12, color: theme.colors.textSecondary },
  when: { marginTop: 2, fontSize: 12, color: theme.colors.textSecondary },
  linkRow: { flexDirection: "row", gap: theme.spacing(3), marginTop: theme.spacing(1) },
  link: { fontSize: 13, fontWeight: "700", color: theme.colors.primary }
});
