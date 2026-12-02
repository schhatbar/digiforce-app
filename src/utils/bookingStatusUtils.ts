import type { LeadBookingStatus } from "@api/salesApi";
import type { SalesLead } from "@types/domain";
import {
  calendarDayKey,
  DEFAULT_APP_TIMEZONE,
  isCalendarDateBeforeToday,
  isCalendarDateTodayOrLater
} from "@utils/calendarDay";
import { isOverdueFollowUpApplicable } from "@utils/salesPipelineStage";

export type BookingOverdueItem = {
  key: string;
  leadId: string | null;
  clientId?: string | null;
  companyName: string;
  followUpAt: string | null;
  source: "lead" | "followUp";
};

export type NormalizeBookingStatusOptions = {
  /** Omit this lead from the block list (e.g. detail screen while clearing its overdue date). */
  excludeLeadId?: string | null;
};

function resolveCompanyName(
  leadId: string | null | undefined,
  leadsById: Map<string, SalesLead>,
  fallback?: string | null
): string {
  if (leadId) {
    return leadsById.get(leadId)?.companyName ?? fallback ?? "Lead";
  }
  return fallback || "Client meeting";
}

export function bookingOverdueNavigationTarget(
  item: Pick<BookingOverdueItem, "leadId" | "clientId">
):
  | { name: "LeadDetail"; params: { leadId: string } }
  | { name: "ClientDetail"; params: { clientId: string } }
  | null {
  if (item.leadId) return { name: "LeadDetail", params: { leadId: item.leadId } };
  if (item.clientId) return { name: "ClientDetail", params: { clientId: item.clientId } };
  return null;
}

function formatDueDay(iso: string | null | undefined): string {
  if (!iso) return "";
  const key = calendarDayKey(iso, DEFAULT_APP_TIMEZONE);
  if (!key) return "";
  const [year, month, day] = key.split("-");
  return `${day}/${month}/${year}`;
}

/** Client-side copy matching backend buildBlockMessage. */
export function buildBookingBlockMessageFromItems(items: BookingOverdueItem[]): string {
  const labels: string[] = [];
  const seen = new Set<string>();
  for (const item of items || []) {
    const name = String(item.companyName || "").trim() || "Untitled";
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const due = formatDueDay(item.followUpAt);
    labels.push(due ? `${name}, due ${due}` : name);
  }
  const prefix =
    "Log an update on overdue booked meetings (or complete them in DigiForce) before booking a new call/meeting.";
  if (!labels.length) return prefix;
  const shown = labels.slice(0, 5);
  const extra = labels.length - shown.length;
  const list = shown.join("; ") + (extra > 0 ? `; and ${extra} more` : "");
  return `${prefix} Still overdue: ${list}.`;
}

/**
 * True when scheduling a follow-up on THIS lead clears its overdue date (new due ≥ today).
 * Matches backend `isClearingOverdueLead` — overdue leads must not deadlock each other.
 */
export function isClearingOverdueLead(
  lead: Pick<SalesLead, "followUpAt"> | null | undefined,
  dueAt: string | Date | null | undefined
): boolean {
  if (!lead || dueAt == null || dueAt === "") return false;
  if (!isCalendarDateTodayOrLater(dueAt)) return false;
  return Boolean(lead.followUpAt && isCalendarDateBeforeToday(lead.followUpAt));
}

/**
 * Client-side guard: align banner with list overdue rules.
 * - Stage-exempt leads are ignored when lead stage is known
 * - Only calendar days strictly before today count as overdue (today/future never block)
 * - Stale open follow-up tasks are ignored when the lead's followUpAt is already today or later
 * - Optional excludeLeadId mirrors backend booking-guard exclude while clearing that lead
 */
export function normalizeBookingStatus(
  status: LeadBookingStatus,
  leadsById: Map<string, SalesLead>,
  options: NormalizeBookingStatusOptions = {}
): LeadBookingStatus & { actionableItems: BookingOverdueItem[] } {
  const excludeId = options.excludeLeadId ? String(options.excludeLeadId) : null;
  const seenLeadIds = new Set<string>();
  const actionableItems: BookingOverdueItem[] = [];

  const overdueLeads = status.overdueLeads.filter(item => {
    if (!item.id) return false;
    if (excludeId && item.id === excludeId) return false;
    const lead = leadsById.get(item.id);
    if (lead && !isOverdueFollowUpApplicable(lead.stage)) return false;
    const due = item.followUpAt ?? lead?.followUpAt ?? null;
    if (!isCalendarDateBeforeToday(due)) return false;
    if (seenLeadIds.has(item.id)) return false;
    seenLeadIds.add(item.id);
    actionableItems.push({
      key: `lead-${item.id}`,
      leadId: item.id,
      clientId: null,
      companyName: item.companyName || resolveCompanyName(item.id, leadsById),
      followUpAt: due,
      source: "lead"
    });
    return true;
  });

  const overdueFollowUps = status.overdueFollowUps.filter(item => {
    const leadId = item.leadId ? String(item.leadId) : null;
    if (excludeId && leadId && leadId === excludeId) return false;
    if (leadId) {
      const lead = leadsById.get(leadId);
      if (lead && !isOverdueFollowUpApplicable(lead.stage)) return false;
    }

    if (!isCalendarDateBeforeToday(item.dueAt)) return false;
    // Booked meetings stay overdue until an activity update / GPS complete — not when
    // lead.followUpAt is moved. Stale non-booking tasks still yield if the lead date is current.
    if (!item.isBookedMeeting) {
      if (!leadId) return false;
      const lead = leadsById.get(leadId);
      const leadFollowUpAt = lead?.followUpAt ?? item.leadFollowUpAt ?? null;
      if (leadFollowUpAt && !isCalendarDateBeforeToday(leadFollowUpAt)) return false;
    }
    if (leadId && seenLeadIds.has(leadId)) return false;
    if (leadId) seenLeadIds.add(leadId);
    actionableItems.push({
      key: `followup-${item.id}`,
      leadId,
      clientId: item.clientId ?? null,
      companyName: resolveCompanyName(leadId, leadsById, item.companyName),
      followUpAt: item.dueAt,
      source: "followUp"
    });
    return true;
  });

  const blocked = actionableItems.length > 0;

  return {
    blocked,
    overdueLeadCount: overdueLeads.length,
    overdueFollowUpCount: overdueFollowUps.length,
    overdueLeads,
    overdueFollowUps,
    actionableItems
  };
}
