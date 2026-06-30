import { theme } from "@theme/theme";

export type LeadScheduleBucket = "past" | "today" | "future";

export type FollowUpDisplayState = {
  bucket: LeadScheduleBucket | "unset";
  accent: string;
  text: string;
  label: string;
};

export function getLeadScheduleBucket(
  iso: string | null | undefined
): LeadScheduleBucket | null {
  if (iso == null || iso === "") return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(d);
  target.setHours(0, 0, 0, 0);

  if (target.getTime() < today.getTime()) return "past";
  if (target.getTime() === today.getTime()) return "today";
  return "future";
}

export function getBucketColors(bucket: LeadScheduleBucket) {
  switch (bucket) {
    case "past":
      return { accent: theme.colors.error, text: theme.colors.error };
    case "today":
      return { accent: theme.colors.warning, text: theme.colors.warning };
    case "future":
      return { accent: theme.colors.success, text: theme.colors.success };
    default:
      return { accent: theme.colors.primary, text: theme.colors.textSecondary };
  }
}

function formatScheduleDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

/** Row label + colors for list follow-up line (red / yellow / green / unset). */
export function getFollowUpDisplayState(
  followUpAt: string | null | undefined
): FollowUpDisplayState {
  const bucket = getLeadScheduleBucket(followUpAt);
  if (bucket == null) {
    return {
      bucket: "unset",
      accent: theme.colors.warning,
      text: theme.colors.warning,
      label: "Follow-up not set — schedule required"
    };
  }
  const colors = getBucketColors(bucket);
  const dateLabel = formatScheduleDate(followUpAt!);
  if (bucket === "past") {
    return {
      bucket,
      accent: colors.accent,
      text: colors.text,
      label: `Overdue · ${dateLabel}`
    };
  }
  if (bucket === "today") {
    return {
      bucket,
      accent: colors.accent,
      text: colors.text,
      label: `Due today · ${dateLabel}`
    };
  }
  return {
    bucket,
    accent: colors.accent,
    text: colors.text,
    label: `Follow-up · ${dateLabel}`
  };
}

function bucketRank(bucket: LeadScheduleBucket | null): number {
  if (bucket === "today") return 0;
  if (bucket === "future") return 1;
  if (bucket === null) return 2;
  return 3;
}

export function sortFollowUpTabLeads<T extends { followUpAt?: string | null }>(leads: T[]): T[] {
  return [...leads].sort((a, b) => {
    const rankA = bucketRank(getLeadScheduleBucket(a.followUpAt));
    const rankB = bucketRank(getLeadScheduleBucket(b.followUpAt));
    if (rankA !== rankB) return rankA - rankB;
    const timeA = a.followUpAt ? new Date(a.followUpAt).getTime() : Number.MAX_SAFE_INTEGER;
    const timeB = b.followUpAt ? new Date(b.followUpAt).getTime() : Number.MAX_SAFE_INTEGER;
    return timeA - timeB;
  });
}

export function sortHistoryTabLeads<T extends { followUpAt?: string | null }>(leads: T[]): T[] {
  return [...leads]
    .filter(lead => getLeadScheduleBucket(lead.followUpAt) === "past")
    .sort((a, b) => {
      const timeA = a.followUpAt ? new Date(a.followUpAt).getTime() : 0;
      const timeB = b.followUpAt ? new Date(b.followUpAt).getTime() : 0;
      return timeB - timeA;
    });
}

export type LeadListTab = "leads" | "today" | "overdue";

export function sortTodayTabLeads<T extends { followUpAt?: string | null }>(leads: T[]): T[] {
  return [...leads]
    .filter(lead => getLeadScheduleBucket(lead.followUpAt) === "today")
    .sort((a, b) => {
      const timeA = a.followUpAt ? new Date(a.followUpAt).getTime() : 0;
      const timeB = b.followUpAt ? new Date(b.followUpAt).getTime() : 0;
      return timeA - timeB;
    });
}

export function partitionLeadsByListTab<T extends { followUpAt?: string | null }>(
  leads: T[]
): { leadsTab: T[]; todayTab: T[]; overdueTab: T[] } {
  const leadsTab: T[] = [];
  const todayTab: T[] = [];
  const overdueTab: T[] = [];

  leads.forEach(lead => {
    const bucket = getLeadScheduleBucket(lead.followUpAt);
    leadsTab.push(lead);
    if (bucket === "today") todayTab.push(lead);
    if (bucket === "past") overdueTab.push(lead);
  });

  return {
    leadsTab: sortFollowUpTabLeads(leadsTab),
    todayTab: sortTodayTabLeads(todayTab),
    overdueTab: sortHistoryTabLeads(overdueTab)
  };
}

/** @deprecated Use partitionLeadsByListTab */
export function partitionLeadsBySchedule<T extends { followUpAt?: string | null }>(
  leads: T[]
): { followUpTab: T[]; historyTab: T[] } {
  const followUpTab: T[] = [];
  const historyTab: T[] = [];
  leads.forEach(lead => {
    const bucket = getLeadScheduleBucket(lead.followUpAt);
    if (bucket === "past") {
      historyTab.push(lead);
    } else {
      followUpTab.push(lead);
    }
  });
  return {
    followUpTab: sortFollowUpTabLeads(followUpTab),
    historyTab: sortHistoryTabLeads(historyTab)
  };
}
