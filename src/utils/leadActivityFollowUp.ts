import { completeFollowUp, createFollowUp, listFollowUps, patchLead } from "@api/salesApi";
import type { LeadActivityFieldsValue } from "@components/sales/LeadActivityFieldsForm";
import { formatMeetingMode } from "@config/salesLeadMeetingModes";
import { formatLeadDateTime } from "@config/salesSpanco";
import type { FollowUpType, LeadType } from "@types/domain";
import { isCalendarDateBeforeToday } from "@utils/calendarDay";

function trimOrUndefined(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function appendLine(lines: string[], label: string, value: string | null | undefined) {
  const trimmed = value?.trim();
  if (trimmed) {
    lines.push(`${label}: ${trimmed}`);
  }
}

/** Build multiline notes from activity fields for follow-up history. */
export function buildActivityNotes(
  draft: LeadActivityFieldsValue,
  leadType: LeadType
): string {
  const lines: string[] = [];

  if (leadType === "meeting") {
    appendLine(lines, "Company website", draft.companyWebsite);
    if (draft.meetingAt) {
      lines.push(`Meeting date: ${formatLeadDateTime(draft.meetingAt)}`);
    }
    if (draft.meetingMode) {
      lines.push(`Meeting mode: ${formatMeetingMode(draft.meetingMode)}`);
    }
    appendLine(lines, "City", draft.location);
    appendLine(lines, "State", draft.state);
    appendLine(lines, "Country", draft.country);
    appendLine(lines, "Brief summary", draft.briefSummary);
  } else {
    if (draft.firstCallAt) {
      lines.push(`Call date: ${formatLeadDateTime(draft.firstCallAt)}`);
    }
    appendLine(lines, "Calling feedback", draft.callingFeedback);
  }

  appendLine(lines, "Service pitched", draft.productPitch);
  appendLine(lines, "Notes", draft.notes);

  return lines.join("\n");
}

function resolveFollowUpType(
  leadType: LeadType,
  meetingMode: LeadActivityFieldsValue["meetingMode"]
): FollowUpType {
  if (leadType === "meeting") {
    return meetingMode === "online" ? "online_meeting" : "meeting";
  }
  return "call";
}

function buildPatchLeadBody(draft: LeadActivityFieldsValue) {
  return {
    location: trimOrUndefined(draft.location),
    state: trimOrUndefined(draft.state),
    country: trimOrUndefined(draft.country),
    productPitch: trimOrUndefined(draft.productPitch),
    notes: trimOrUndefined(draft.notes),
    companyWebsite: draft.companyWebsite,
    meetingAt: draft.meetingAt ?? undefined,
    firstCallAt: draft.firstCallAt ?? undefined,
    followUpAt: draft.followUpAt ?? undefined,
    meetingMode: draft.meetingMode ?? undefined,
    briefSummary: draft.briefSummary,
    callingFeedback: draft.callingFeedback
  };
}

/** Close open past-due follow-up tasks so a reschedule actually clears the booking block. */
async function completeOverdueOpenFollowUps(leadId: string): Promise<void> {
  const existing = await listFollowUps({ leadId });
  const overdueOpen = existing.filter(
    fu =>
      (fu.completedAt == null || fu.completedAt === "") &&
      fu.dueAt != null &&
      isCalendarDateBeforeToday(fu.dueAt)
  );

  for (const fu of overdueOpen) {
    if (fu.type === "meeting") continue;
    await completeFollowUp(fu.id, {
      outcome: "completed",
      notes: "Auto-completed after follow-up date was rescheduled"
    });
  }
}

export interface SyncActivityFollowUpsInput {
  leadId: string;
  leadType: LeadType;
  draft: LeadActivityFieldsValue;
  canCreateFollowUp: boolean;
}

/** Patch lead activity fields and create completed + scheduled follow-ups when permitted. */
export async function saveActivityWithFollowUps({
  leadId,
  leadType,
  draft,
  canCreateFollowUp
}: SyncActivityFollowUpsInput): Promise<void> {
  const followUpType = resolveFollowUpType(leadType, draft.meetingMode);
  const activityNotes = buildActivityNotes(draft, leadType);
  const activityDate = leadType === "meeting" ? draft.meetingAt : draft.firstCallAt;

  // Schedule next follow-up FIRST while the lead may still be overdue so the backend
  // booking-guard skip (clearing overdue) applies. Patching followUpAt first would
  // clear overdue and then deadlock against other overdue leads.
  if (canCreateFollowUp && draft.followUpAt) {
    await createFollowUp({
      leadId,
      type: followUpType,
      dueAt: draft.followUpAt,
      notes: "Next follow-up scheduled from activity"
    });
  }

  const patchBody = buildPatchLeadBody(draft);
  // followUpAt already synced by createFollowUp when scheduled above
  if (canCreateFollowUp && draft.followUpAt) {
    delete (patchBody as { followUpAt?: string | null }).followUpAt;
  }
  await patchLead(leadId, patchBody);

  if (draft.followUpAt && !isCalendarDateBeforeToday(draft.followUpAt)) {
    try {
      await completeOverdueOpenFollowUps(leadId);
    } catch {
      /* backend clearOverdueOpenFollowUpsForLead is the source of truth when available */
    }
  }

  if (!canCreateFollowUp) {
    return;
  }

  if (activityDate) {
    const created = await createFollowUp({
      leadId,
      type: followUpType,
      dueAt: activityDate,
      notes: activityNotes || undefined
    });
    if (followUpType !== "meeting") {
      await completeFollowUp(created.id, {
        outcome: "completed",
        notes: activityNotes || undefined
      });
    }
  }
}
