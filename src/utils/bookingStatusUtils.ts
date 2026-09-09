import type { LeadBookingStatus } from "@api/salesApi";
import type { SalesLead } from "@types/domain";
import {
  isCalendarDateBeforeToday,
  isCalendarDateTodayOrLater
} from "@utils/calendarDay";
import { isOverdueFollowUpApplicable } from "@utils/salesPipelineStage";

export type BookingOverdueItem = {
  key: string;
  leadId: string;
  companyName: string;
  followUpAt: string | null;
  source: "lead" | "followUp";
};

export type NormalizeBookingStatusOptions = {
  /** Omit this lead from the block list (e.g. detail screen while clearing its overdue date). */
  excludeLeadId?: string | null;
};

function resolveCompanyName(
  leadId: string,
  leadsById: Map<string, SalesLead>,
  fallback?: string | null
): string {
  return leadsById.get(leadId)?.companyName ?? fallback ?? "Lead";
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
      companyName: item.companyName || resolveCompanyName(item.id, leadsById),
      followUpAt: due,
      source: "lead"
    });
    return true;
  });

  const overdueFollowUps = status.overdueFollowUps.filter(item => {
    if (!item.leadId) return false;
    if (excludeId && item.leadId === excludeId) return false;
    const lead = leadsById.get(item.leadId);
    if (lead && !isOverdueFollowUpApplicable(lead.stage)) return false;

    const leadFollowUpAt = lead?.followUpAt ?? item.leadFollowUpAt ?? null;
    // Lead already rescheduled — do not block on stale open follow-up tasks.
    if (leadFollowUpAt && !isCalendarDateBeforeToday(leadFollowUpAt)) return false;
    if (!isCalendarDateBeforeToday(item.dueAt)) return false;
    if (seenLeadIds.has(item.leadId)) return false;
    seenLeadIds.add(item.leadId);
    actionableItems.push({
      key: `followup-${item.id}`,
      leadId: item.leadId,
      companyName: resolveCompanyName(item.leadId, leadsById, item.companyName),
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
