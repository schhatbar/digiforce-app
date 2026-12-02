import type { FollowUpType, SalesFollowUp } from "@types/domain";

export type VisitStatus = "not_started" | "in_meeting" | "completed_on_site";

export function requiresOnSiteGps(followUp: Pick<SalesFollowUp, "type"> | FollowUpType): boolean {
  const type = typeof followUp === "string" ? followUp : followUp?.type;
  return type === "meeting";
}

export function visitStatusLabel(status?: string | null): string {
  if (status === "in_meeting") return "In meeting";
  if (status === "completed_on_site") return "Completed on site";
  return "Not started";
}

export const MANUAL_COMPLETE_NOTES_MIN = 10;

export function isManualCompleteAllowed(followUp?: Pick<SalesFollowUp, "manualCompleteAllowedAt"> | null): boolean {
  return Boolean(followUp?.manualCompleteAllowedAt);
}

export function dayRangeIso(day: Date): { from: string; to: string } {
  const start = new Date(day);
  start.setHours(0, 0, 0, 0);
  const end = new Date(day);
  end.setHours(23, 59, 59, 999);
  return { from: start.toISOString(), to: end.toISOString() };
}
