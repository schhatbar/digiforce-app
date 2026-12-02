import { requiresOnSiteGps } from "@utils/salesMeetingVisit";

/** Matches backend `openBookedMeetingExistsMessage('client')`. */
export const OPEN_BOOKING_EXISTS_MESSAGE_CLIENT =
  "This client already has an open booked meeting. Complete, cancel, or delete it, or log today's activity update first, before booking another.";

/** Matches backend `openBookedMeetingExistsMessage('lead')`. */
export const OPEN_BOOKING_EXISTS_MESSAGE_LEAD =
  "This lead already has an open booked meeting. Complete, cancel, or delete it, or log today's activity update first, before booking another.";

/** Matches backend `OPEN_ON_SITE_BOOKING_BLOCK_MESSAGE`. */
export const OPEN_ON_SITE_BOOKING_BLOCK_MESSAGE =
  "Complete this in-person meeting in the DigiForce app (Start meeting, then Complete meeting) before booking another.";

/** Matches backend `OPEN_ON_SITE_IN_PROGRESS_MESSAGE`. */
export const OPEN_ON_SITE_IN_PROGRESS_MESSAGE =
  "This in-person meeting is already in progress. Tap Complete meeting at the client (within 200m of the start pin) before booking another.";

/** Matches web salesMeetingBooking — unlocks Meeting / Online meeting logs. */
export function followUpUnlocksMeetingLog(row: {
  outcome?: string | null;
  isBookedMeeting?: boolean | null;
  completedAt?: string | null;
  meetingPurpose?: string | null;
} | null | undefined): boolean {
  if (!row) return false;
  if (row.outcome === "cancelled") return false;
  if (row.isBookedMeeting) return true;
  if (row.completedAt) return false;
  if (row.outcome && row.outcome !== "scheduled") return false;
  return Boolean(row.meetingPurpose && String(row.meetingPurpose).trim());
}

/** Meeting / Online logs are "now". Empty string means the update is allowed. */
export function bookedMeetingUpdateTooEarlyMessage(
  row: {
    isBookedMeeting?: boolean | null;
    completedAt?: string | null;
    outcome?: string | null;
    dueAt?: string | null;
  } | null | undefined,
  now: Date = new Date()
): string {
  if (!row?.isBookedMeeting || !row.dueAt) return "";
  if (row.completedAt) return "";
  if (row.outcome && row.outcome !== "scheduled") return "";
  const due = new Date(row.dueAt);
  if (Number.isNaN(due.getTime()) || due.getTime() <= now.getTime()) return "";
  const when = due.toLocaleString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  });
  return `This update is earlier than the booked meeting (${when}). Reschedule the meeting first if you need to log it early.`;
}

export function findOpenBookedMeeting<T extends Parameters<typeof followUpUnlocksMeetingLog>[0]>(
  rows: T[] | null | undefined
): T | null {
  if (!Array.isArray(rows) || !rows.length) return null;
  return rows.find(row => followUpUnlocksMeetingLog(row)) || null;
}

type OpenBookingRow = {
  type?: string | null;
  visitStatus?: string | null;
  completedAt?: string | null;
} | null | undefined;

/** Same rules as backend `assertHonorSystemCompleteBlocked(row, 'completed')`. */
export function isOnSiteMeetingIncomplete(row: OpenBookingRow): boolean {
  if (!row || !requiresOnSiteGps(row as { type: string })) return false;
  if (row.visitStatus === "completed_on_site") return false;
  if (row.completedAt && row.visitStatus !== "in_meeting") return false;
  return true;
}

export function openBookedMeetingConflictMessage(
  row: OpenBookingRow,
  party: "client" | "lead" = "client"
): string | null {
  if (!row) return null;
  if (isOnSiteMeetingIncomplete(row)) {
    if (row.visitStatus === "in_meeting") return OPEN_ON_SITE_IN_PROGRESS_MESSAGE;
    return OPEN_ON_SITE_BOOKING_BLOCK_MESSAGE;
  }
  return party === "lead" ? OPEN_BOOKING_EXISTS_MESSAGE_LEAD : OPEN_BOOKING_EXISTS_MESSAGE_CLIENT;
}
