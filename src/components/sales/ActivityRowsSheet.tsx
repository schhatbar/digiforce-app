import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getApiErrorMessage } from "@api/client";
import {
  getBookedMeetingActivityRows,
  type ActivityDetailRow,
  type ActivityPartyGroup,
  type ActivityRowsParams
} from "@api/salesApi";
import { BottomSheetModal } from "@components/ui/BottomSheetModal";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { formatMeetingPurpose } from "@constants/salesMeetingPurpose";
import { formatDateTimeDisplay } from "@utils/dateFormat";
import { theme } from "@theme/theme";

const PAGE_SIZE = 5;

const TYPE_LABEL: Record<string, string> = {
  call: "Call",
  meeting: "Meeting update",
  online_meeting: "Online meeting update",
  other: "General",
  feedback: "Feedback",
  tbro: "Follow-up"
};

function activityTypeLabel(row: { type?: string; isBookedMeeting?: boolean }) {
  if (row.isBookedMeeting) {
    return row.type === "online_meeting" ? "Online meeting" : "Booked meeting";
  }
  return TYPE_LABEL[row.type || ""] || "Update";
}

const PARTY_TONE = {
  client: { label: "Client", bg: "#D1FAE5", fg: "#065F46" },
  lead: { label: "Lead", bg: "#EDE9FE", fg: "#5B21B6" },
  unknown: { label: "Unlinked", bg: "#F3F4F6", fg: "#374151" }
};

export type ActivityDrill = {
  kind: string;
  label: string;
  status: "done" | "pending";
  window: NonNullable<ActivityRowsParams["window"]>;
  audience: NonNullable<ActivityRowsParams["audience"]>;
  purpose?: string;
};

type Filters = {
  from?: string;
  to?: string;
  assignedUserId?: string;
  types?: string;
};

function whenLabel(row: ActivityDetailRow) {
  const value = row.dueAt || row.createdAt;
  if (!value) return "No date";
  const prefix = row.isBookedMeeting || row.dueAt ? "Meeting date" : "Logged";
  return `${prefix}: ${formatDateTimeDisplay(value)}`;
}

function ActivityLine({
  row,
  status,
  onOpenClient,
  onOpenLead
}: {
  row: ActivityDetailRow;
  status: "done" | "pending";
  onOpenClient?: (clientId: string) => void;
  onOpenLead?: (leadId: string) => void;
}) {
  const [details, setDetails] = useState(false);
  return (
    <View style={styles.activity}>
      <View style={styles.activityTop}>
        <Text style={styles.activityType}>{activityTypeLabel(row)}</Text>
        <Text style={[styles.pill, status === "done" ? styles.pillDone : styles.pillPending]}>
          {status === "done" ? "Done" : "Pending"}
        </Text>
      </View>
      <Text style={styles.activityMeta}>
        {whenLabel(row)}
        {row.assigneeName ? ` · ${row.assigneeName}` : ""}
        {row.meetingPurpose ? ` · ${formatMeetingPurpose(row.meetingPurpose)}` : ""}
        {row.tbroAt ? ` · TBRO ${formatDateTimeDisplay(row.tbroAt)}` : ""}
      </Text>
      <View style={styles.linkRow}>
        <Pressable onPress={() => setDetails(v => !v)} accessibilityRole="button">
          <Text style={styles.link}>{details ? "Hide details" : "Details"}</Text>
        </Pressable>
        {row.clientId && onOpenClient ? (
          <Pressable onPress={() => onOpenClient(row.clientId!)} accessibilityRole="link">
            <Text style={styles.link}>Open client</Text>
          </Pressable>
        ) : null}
        {!row.clientId && row.leadId && onOpenLead ? (
          <Pressable onPress={() => onOpenLead(row.leadId!)} accessibilityRole="link">
            <Text style={styles.link}>Open lead</Text>
          </Pressable>
        ) : null}
      </View>
      {details ? (
        <View style={styles.details}>
          {row.completedAt ? <Text style={styles.detailLine}>Completed: {formatDateTimeDisplay(row.completedAt)}</Text> : null}
          {row.notes ? <Text style={styles.detailLine}>{row.notes}</Text> : null}
          {row.createdByName ? <Text style={styles.detailLine}>Logged by {row.createdByName}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

function PartyGroup({
  group,
  open,
  onToggle,
  onOpenClient,
  onOpenLead
}: {
  group: ActivityPartyGroup;
  open: boolean;
  onToggle: () => void;
  onOpenClient?: (clientId: string) => void;
  onOpenLead?: (leadId: string) => void;
}) {
  const tone = PARTY_TONE[group.partyKind === "client" || group.partyKind === "lead" ? group.partyKind : "unknown"];
  const who = [group.contactName, group.code].filter(Boolean).join(" · ");
  const done = group.doneActivities ?? [];
  const pending = group.pendingActivities ?? [];
  return (
    <View style={[styles.group, group.partyKind === "client" ? styles.groupClient : styles.groupLead]}>
      <Pressable onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.groupHead}>
        <Ionicons name={open ? "chevron-down" : "chevron-forward"} size={16} color={theme.colors.textSecondary} />
        <View style={styles.groupText}>
          <View style={styles.groupTitleRow}>
            <Text style={[styles.badge, { backgroundColor: tone.bg, color: tone.fg }]}>{tone.label}</Text>
            <Text style={styles.groupName} numberOfLines={1}>
              {group.companyName || "Unknown"}
            </Text>
          </View>
          {who ? <Text style={styles.groupWho}>{who}</Text> : null}
        </View>
        <View style={styles.countCol}>
          <Text style={styles.countDone}>{group.doneCount ?? done.length} done</Text>
          <Text style={styles.countPending}>{group.pendingCount ?? pending.length} pending</Text>
        </View>
      </Pressable>
      {group.clientId && onOpenClient ? (
        <Pressable onPress={() => onOpenClient(group.clientId!)} style={styles.openRecord}>
          <Text style={styles.link}>Open client</Text>
        </Pressable>
      ) : null}
      {!group.clientId && group.leadId && onOpenLead ? (
        <Pressable onPress={() => onOpenLead(group.leadId!)} style={styles.openRecord}>
          <Text style={styles.link}>Open lead</Text>
        </Pressable>
      ) : null}
      {open ? (
        <View style={styles.groupBody}>
          <Text style={styles.sectionLabel}>Done {done.length}</Text>
          {done.length === 0 ? <Text style={styles.empty}>Nothing done in this filter.</Text> : null}
          {done.map(row => (
            <ActivityLine key={row.id} row={row} status="done" onOpenClient={onOpenClient} onOpenLead={onOpenLead} />
          ))}
          <Text style={[styles.sectionLabel, styles.sectionGap]}>Pending {pending.length}</Text>
          {pending.length === 0 ? <Text style={styles.empty}>Nothing still ahead in this filter.</Text> : null}
          {pending.map(row => (
            <ActivityLine key={row.id} row={row} status="pending" onOpenClient={onOpenClient} onOpenLead={onOpenLead} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function ActivityRowsSheet({
  drill,
  filters,
  onClose,
  onOpenClient,
  onOpenLead
}: {
  drill: ActivityDrill | null;
  filters: Filters;
  onClose: () => void;
  onOpenClient?: (clientId: string) => void;
  onOpenLead?: (leadId: string) => void;
}) {
  const [tab, setTab] = useState<"done" | "pending">(drill?.status || "done");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [openKeys, setOpenKeys] = useState<string[]>([]);

  useEffect(() => {
    if (drill) {
      setTab(drill.status);
      setSearchInput("");
      setSearch("");
      setPage(1);
      setOpenKeys([]);
    }
  }, [drill?.kind, drill?.status, drill?.window, drill?.audience, drill?.purpose]);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
    setOpenKeys([]);
  }, [search, tab]);

  const params: ActivityRowsParams = {
    kind: drill?.kind || "bookings",
    status: tab,
    window: drill?.window,
    audience: drill?.audience,
    from: filters.from,
    to: filters.to,
    assignedUserId: filters.assignedUserId,
    types: drill?.kind === "bookings" ? filters.types : undefined,
    purpose: drill?.purpose,
    q: search || undefined,
    page,
    limit: PAGE_SIZE
  };

  const { data, isLoading, isError, error, isFetching } = useQuery({
    queryKey: ["booked-meeting-activity-rows", params],
    queryFn: () => getBookedMeetingActivityRows(params),
    enabled: Boolean(drill),
    placeholderData: keepPreviousData
  });

  const groups = data?.groups ?? [];
  const counts = data?.counts;

  return (
    <BottomSheetModal visible={Boolean(drill)} onClose={onClose} title={drill?.label || "Activity"} scrollable maxHeight="88%">
      <View style={styles.tabs}>
        <Pressable
          onPress={() => setTab("done")}
          style={[styles.tab, tab === "done" && styles.tabOn]}
          accessibilityRole="tab"
          accessibilityState={{ selected: tab === "done" }}
        >
          <Text style={[styles.tabText, tab === "done" && styles.tabTextOn]}>Completed {counts?.done ?? ""}</Text>
        </Pressable>
        <Pressable
          onPress={() => setTab("pending")}
          style={[styles.tab, tab === "pending" && styles.tabOnPending]}
          accessibilityRole="tab"
          accessibilityState={{ selected: tab === "pending" }}
        >
          <Text style={[styles.tabText, tab === "pending" && styles.tabTextOn]}>Pending {counts?.pending ?? ""}</Text>
        </Pressable>
      </View>
      <TextInput
        value={searchInput}
        onChangeText={setSearchInput}
        placeholder="Search by company or contact name…"
        placeholderTextColor={theme.colors.textSecondary}
        style={styles.search}
        autoCorrect={false}
        accessibilityLabel="Search by company or contact name"
      />
      {isLoading ? <LoadingSpinner /> : null}
      {isError ? <Text style={styles.error}>{getApiErrorMessage(error, "Could not load rows.")}</Text> : null}
      {!isLoading && !isError && groups.length === 0 ? (
        <Text style={styles.empty}>
          {search ? `No clients or leads match “${search}”.` : "Nothing for this selection."}
        </Text>
      ) : null}
      {!isLoading && groups.length > 0 ? (
        <View style={isFetching ? styles.dim : undefined}>
          <View style={styles.summaryRow}>
            <Text style={styles.summary}>
              {data?.total ?? 0} clients and leads · {data?.activityTotal ?? 0} meetings
            </Text>
            <Pressable
              onPress={() => setOpenKeys(openKeys.length === groups.length ? [] : groups.map(g => g.partyKey))}
            >
              <Text style={styles.link}>{openKeys.length === groups.length ? "Collapse all" : "Expand all"}</Text>
            </Pressable>
          </View>
          {groups.map(group => (
            <PartyGroup
              key={group.partyKey}
              group={group}
              open={openKeys.includes(group.partyKey)}
              onToggle={() =>
                setOpenKeys(keys =>
                  keys.includes(group.partyKey) ? keys.filter(key => key !== group.partyKey) : [...keys, group.partyKey]
                )
              }
              onOpenClient={onOpenClient}
              onOpenLead={onOpenLead}
            />
          ))}
          {(data?.totalPages ?? 1) > 1 ? (
            <View style={styles.pager}>
              <Pressable disabled={page <= 1} onPress={() => setPage(p => Math.max(1, p - 1))}>
                <Text style={[styles.link, page <= 1 && styles.linkOff]}>Previous</Text>
              </Pressable>
              <Text style={styles.summary}>
                Page {page} of {data?.totalPages}
              </Text>
              <Pressable disabled={page >= (data?.totalPages ?? 1)} onPress={() => setPage(p => p + 1)}>
                <Text style={[styles.link, page >= (data?.totalPages ?? 1) && styles.linkOff]}>Next</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      ) : null}
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: "row", gap: theme.spacing(2), marginBottom: theme.spacing(2) },
  tab: {
    flex: 1,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: theme.spacing(2),
    alignItems: "center"
  },
  tabOn: { backgroundColor: "#D1FAE5", borderColor: "#6EE7B7" },
  tabOnPending: { backgroundColor: "#E0F2FE", borderColor: "#7DD3FC" },
  tabText: { fontSize: 13, fontWeight: "700", color: theme.colors.textSecondary },
  tabTextOn: { color: theme.colors.text },
  search: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: theme.spacing(2)
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing(2)
  },
  summary: { fontSize: 12, color: theme.colors.textSecondary, flexShrink: 1 },
  group: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderLeftWidth: 4,
    borderRadius: 12,
    marginBottom: theme.spacing(2),
    overflow: "hidden"
  },
  groupClient: { borderLeftColor: "#10B981" },
  groupLead: { borderLeftColor: "#8B5CF6" },
  groupHead: { flexDirection: "row", alignItems: "center", gap: theme.spacing(2), padding: theme.spacing(3) },
  groupText: { flex: 1, minWidth: 0 },
  groupTitleRow: { flexDirection: "row", alignItems: "center", gap: theme.spacing(2) },
  badge: { overflow: "hidden", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, fontSize: 11, fontWeight: "700" },
  groupName: { flex: 1, fontSize: 14, fontWeight: "700", color: theme.colors.text },
  groupWho: { marginTop: 2, fontSize: 12, color: theme.colors.textSecondary },
  countCol: { alignItems: "flex-end" },
  countDone: { fontSize: 11, fontWeight: "700", color: "#065F46" },
  countPending: { fontSize: 11, fontWeight: "700", color: "#0369A1" },
  openRecord: { paddingHorizontal: theme.spacing(3), paddingBottom: theme.spacing(2) },
  groupBody: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.colors.border, padding: theme.spacing(3) },
  sectionLabel: { fontSize: 11, fontWeight: "800", letterSpacing: 0.4, textTransform: "uppercase", color: "#065F46" },
  sectionGap: { marginTop: theme.spacing(2), color: "#0369A1" },
  activity: {
    marginTop: theme.spacing(2),
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 10,
    padding: theme.spacing(2)
  },
  activityTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  activityType: { fontSize: 13, fontWeight: "700", color: theme.colors.text },
  activityMeta: { marginTop: 4, fontSize: 12, color: theme.colors.textSecondary },
  pill: { overflow: "hidden", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, fontSize: 11, fontWeight: "700" },
  pillDone: { backgroundColor: "#D1FAE5", color: "#065F46" },
  pillPending: { backgroundColor: "#E0F2FE", color: "#0369A1" },
  linkRow: { flexDirection: "row", gap: theme.spacing(3), marginTop: theme.spacing(1) },
  link: { fontSize: 13, fontWeight: "700", color: theme.colors.primary },
  linkOff: { opacity: 0.35 },
  details: { marginTop: theme.spacing(1) },
  detailLine: { fontSize: 12, color: theme.colors.text, marginTop: 2 },
  empty: { fontSize: 13, color: theme.colors.textSecondary, marginTop: theme.spacing(1) },
  error: { fontSize: 13, color: theme.colors.error },
  dim: { opacity: 0.7 },
  pager: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: theme.spacing(2)
  }
});
