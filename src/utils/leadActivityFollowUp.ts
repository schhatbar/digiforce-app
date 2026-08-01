import { completeFollowUp, createFollowUp, patchLead } from "@api/salesApi";
import type { LeadActivityFieldsValue } from "@components/sales/LeadActivityFieldsForm";
import { formatMeetingMode } from "@config/salesLeadMeetingModes";
import { formatLeadDateTime } from "@config/salesSpanco";
import type { FollowUpType, LeadType } from "@types/domain";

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
  await patchLead(leadId, buildPatchLeadBody(draft));

  if (!canCreateFollowUp) {
    return;
  }

  const followUpType = resolveFollowUpType(leadType, draft.meetingMode);
  const activityNotes = buildActivityNotes(draft, leadType);
  const activityDate = leadType === "meeting" ? draft.meetingAt : draft.firstCallAt;

  if (activityDate) {
    const created = await createFollowUp({
      leadId,
      type: followUpType,
      dueAt: activityDate,
      notes: activityNotes || undefined
    });
    await completeFollowUp(created.id, {
      outcome: "completed",
      notes: activityNotes || undefined
    });
  }

  if (draft.followUpAt) {
    await createFollowUp({
      leadId,
      type: followUpType,
      dueAt: draft.followUpAt,
      notes: "Next follow-up scheduled from activity"
    });
  }
}
