import type { LeadBookingStatus } from "@api/salesApi";
import type { SalesLead } from "@types/domain";
import { isCalendarDateBeforeToday } from "@utils/calendarDay";
import { isOverdueFollowUpApplicable } from "@utils/salesPipelineStage";

export type BookingOverdueItem = {
  key: string;
  leadId: string;
  companyName: string;
  followUpAt: string | null;
  source: "lead" | "followUp";
};

function resolveCompanyName(leadId: string, leadsById: Map<string, SalesLead>): string {
  return leadsById.get(leadId)?.companyName ?? "Lead";
}

/** Client-side guard: align banner with list overdue rules (stage exempt + calendar day). */
export function normalizeBookingStatus(
  status: LeadBookingStatus,
  leadsById: Map<string, SalesLead>
): LeadBookingStatus & { actionableItems: BookingOverdueItem[] } {
  const seenLeadIds = new Set<string>();
  const actionableItems: BookingOverdueItem[] = [];

  const overdueLeads = status.overdueLeads.filter(item => {
    if (!item.id) return false;
    const lead = leadsById.get(item.id);
    if (lead && !isOverdueFollowUpApplicable(lead.stage)) return false;
    if (!isCalendarDateBeforeToday(item.followUpAt)) return false;
    if (seenLeadIds.has(item.id)) return false;
    seenLeadIds.add(item.id);
    actionableItems.push({
      key: `lead-${item.id}`,
      leadId: item.id,
      companyName: item.companyName || resolveCompanyName(item.id, leadsById),
      followUpAt: item.followUpAt,
      source: "lead"
    });
    return true;
  });

  const overdueFollowUps = status.overdueFollowUps.filter(item => {
    if (!item.leadId) return false;
    const lead = leadsById.get(item.leadId);
    if (lead && !isOverdueFollowUpApplicable(lead.stage)) return false;
    if (!isCalendarDateBeforeToday(item.dueAt)) return false;
    if (seenLeadIds.has(item.leadId)) return false;
    seenLeadIds.add(item.leadId);
    actionableItems.push({
      key: `followup-${item.id}`,
      leadId: item.leadId,
      companyName: resolveCompanyName(item.leadId, leadsById),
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
