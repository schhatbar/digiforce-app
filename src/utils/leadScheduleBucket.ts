import { theme } from "@theme/theme";
import { getCalendarDayBucket } from "@utils/calendarDay";
import { isOverdueFollowUpApplicable } from "@utils/salesPipelineStage";

export type LeadScheduleBucket = "past" | "today" | "future";

export type FollowUpChipLabel = "Overdue" | "Today" | "Upcoming" | "Unset";

export type FollowUpDisplayState = {
  bucket: LeadScheduleBucket | "unset";
  isOverdue: boolean;
  accent: string;
  text: string;
  label: string;
  chipLabel: FollowUpChipLabel | null;
};

export function getLeadScheduleBucket(
  iso: string | null | undefined
): LeadScheduleBucket | null {
  return getCalendarDayBucket(iso);
}

/** Earliest actionable due date — lead.followUpAt plus optional open follow-up due from booking status. */
export function getEffectiveFollowUpAt(
  lead: { id?: string; followUpAt?: string | null },
  supplementalDueByLeadId?: Map<string, string>
): string | null {
  const leadDue = lead.followUpAt ?? null;
  const supplemental = lead.id ? supplementalDueByLeadId?.get(lead.id) : undefined;

  if (leadDue && supplemental) {
    const leadTime = new Date(leadDue).getTime();
    const supTime = new Date(supplemental).getTime();
    if (!Number.isNaN(leadTime) && !Number.isNaN(supTime)) {
      return leadTime <= supTime ? leadDue : supplemental;
    }
    return leadDue;
  }

  return leadDue ?? supplemental ?? null;
}

export function buildSupplementalDueByLeadId(
  bookingStatus?: {
    overdueLeads?: { id?: string; followUpAt?: string | null }[];
    overdueFollowUps?: { leadId?: string | null; dueAt?: string | null }[];
  } | null
): Map<string, string> {
  const map = new Map<string, string>();
  if (!bookingStatus) return map;

  (bookingStatus.overdueLeads ?? []).forEach(item => {
    if (!item.id || !item.followUpAt) return;
    map.set(item.id, String(item.followUpAt));
  });

  (bookingStatus.overdueFollowUps ?? []).forEach(item => {
    if (!item.leadId || !item.dueAt) return;
    const leadId = String(item.leadId);
    const dueAt = String(item.dueAt);
    const existing = map.get(leadId);
    if (!existing || new Date(dueAt).getTime() < new Date(existing).getTime()) {
      map.set(leadId, dueAt);
    }
  });

  return map;
}

export function isLeadFollowUpOverdue(
  followUpAt: string | null | undefined,
  stage?: string | null
): boolean {
  const bucket = getLeadScheduleBucket(followUpAt);
  return bucket === "past" && isOverdueFollowUpApplicable(stage);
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
  followUpAt: string | null | undefined,
  stage?: string | null
): FollowUpDisplayState {
  const bucket = getLeadScheduleBucket(followUpAt);
  if (bucket == null) {
    return {
      bucket: "unset",
      isOverdue: false,
      accent: theme.colors.warning,
      text: theme.colors.warning,
      label: "Follow-up not set — schedule required",
      chipLabel: "Unset"
    };
  }

  const colors = getBucketColors(bucket);
  const dateLabel = formatScheduleDate(followUpAt!);
  const overdueApplies = isOverdueFollowUpApplicable(stage);

  if (bucket === "past") {
    if (!overdueApplies) {
      return {
        bucket,
        isOverdue: false,
        accent: theme.colors.textSecondary,
        text: theme.colors.textSecondary,
        label: `Follow-up · ${dateLabel}`,
        chipLabel: null
      };
    }
    return {
      bucket,
      isOverdue: true,
      accent: colors.accent,
      text: colors.text,
      label: `Overdue · ${dateLabel}`,
      chipLabel: "Overdue"
    };
  }

  if (bucket === "today") {
    return {
      bucket,
      isOverdue: false,
      accent: colors.accent,
      text: colors.text,
      label: `Due today · ${dateLabel}`,
      chipLabel: "Today"
    };
  }

  return {
    bucket,
    isOverdue: false,
    accent: colors.accent,
    text: colors.text,
    label: `Follow-up · ${dateLabel}`,
    chipLabel: "Upcoming"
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

export function sortOverdueTabLeads<
  T extends { id?: string; followUpAt?: string | null; stage?: string | null }
>(leads: T[], supplementalDueByLeadId?: Map<string, string>): T[] {
  return [...leads].sort((a, b) => {
    const timeA = new Date(getEffectiveFollowUpAt(a, supplementalDueByLeadId) ?? 0).getTime();
    const timeB = new Date(getEffectiveFollowUpAt(b, supplementalDueByLeadId) ?? 0).getTime();
    return timeB - timeA;
  });
}

/** @deprecated Use sortOverdueTabLeads */
export function sortHistoryTabLeads<T extends { followUpAt?: string | null; stage?: string | null }>(
  leads: T[]
): T[] {
  return sortOverdueTabLeads(leads);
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

export function partitionLeadsByListTab<
  T extends { id?: string; followUpAt?: string | null; stage?: string | null }
>(
  leads: T[],
  options?: { supplementalDueByLeadId?: Map<string, string> }
): {
  leadsTab: T[];
  todayTab: T[];
  overdueTab: T[];
  effectiveFollowUpAtByLeadId: Map<string, string | null>;
} {
  const leadsTab: T[] = [];
  const todayTab: T[] = [];
  const overdueTab: T[] = [];
  const effectiveFollowUpAtByLeadId = new Map<string, string | null>();

  leads.forEach(lead => {
    const effectiveFollowUpAt = getEffectiveFollowUpAt(lead, options?.supplementalDueByLeadId);
    if (lead.id) {
      effectiveFollowUpAtByLeadId.set(lead.id, effectiveFollowUpAt);
    }

    const bucket = getLeadScheduleBucket(effectiveFollowUpAt);
    leadsTab.push(lead);
    if (bucket === "today") todayTab.push(lead);
    if (isLeadFollowUpOverdue(effectiveFollowUpAt, lead.stage)) overdueTab.push(lead);
  });

  return {
    leadsTab: sortFollowUpTabLeads(leadsTab),
    todayTab: sortTodayTabLeads(todayTab),
    overdueTab: sortOverdueTabLeads(overdueTab, options?.supplementalDueByLeadId),
    effectiveFollowUpAtByLeadId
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
