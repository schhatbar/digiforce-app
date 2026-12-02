import { getCompanyWebsiteError } from "./websiteValidation";

export const BRIEF_SUMMARY_MIN_LENGTH = 200;
export const FOLLOW_UP_NOTES_MIN_LENGTH = 200;
export const GENERAL_FOLLOW_UP_NOTES_MIN_LENGTH = 1;
export const BOOKED_MEETING_NOTES_MIN_LENGTH = 1;

export function followUpNotesMinLength({
  type,
  bookedMeeting
}: { type?: string | null; bookedMeeting?: boolean } = {}): number {
  if (bookedMeeting) return BOOKED_MEETING_NOTES_MIN_LENGTH;
  const kind = String(type || "");
  if (kind === "meeting" || kind === "online_meeting") return FOLLOW_UP_NOTES_MIN_LENGTH;
  return GENERAL_FOLLOW_UP_NOTES_MIN_LENGTH;
}

export function getBriefSummaryError(
  value: string | null | undefined,
  { required = false }: { required?: boolean } = {}
): string | null {
  const text = value != null ? String(value).trim() : "";
  if (!text) {
    return required ? "Meeting feedback is required" : null;
  }
  if (text.length < BRIEF_SUMMARY_MIN_LENGTH) {
    return `Meeting feedback must be at least ${BRIEF_SUMMARY_MIN_LENGTH} characters (${text.length}/${BRIEF_SUMMARY_MIN_LENGTH})`;
  }
  return null;
}

export function getCallingFeedbackError(
  value: string | null | undefined,
  { required = false }: { required?: boolean } = {}
): string | null {
  const text = value != null ? String(value).trim() : "";
  if (!text) {
    return required ? "Calling feedback is required" : null;
  }
  return null;
}

export function getFollowUpNotesError(
  value: string | null | undefined,
  {
    required = true,
    minLength = FOLLOW_UP_NOTES_MIN_LENGTH,
    label = "Follow-up update"
  }: { required?: boolean; minLength?: number; label?: string } = {}
): string | null {
  const text = value != null ? String(value).trim() : "";
  if (!text) {
    return required ? `${label} is required` : null;
  }
  if (text.length < minLength) {
    return `${label} must be at least ${minLength} characters (${text.length}/${minLength})`;
  }
  return null;
}

/** Past date/time (including earlier today) is not allowed. */
export function getFutureDateTimeError(
  value: Date | string | null | undefined,
  { required = true, label = "Date and time" }: { required?: boolean; label?: string } = {}
): string | null {
  if (value == null || value === "") {
    return required ? `${label} is required` : null;
  }
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return `${label} is invalid`;
  if (d.getTime() <= Date.now()) {
    return `${label} must be in the future (past date or time is not allowed)`;
  }
  return null;
}

export function validateMeetingActivityFields({
  companyWebsite,
  briefSummary,
  requireBriefSummary = true
}: {
  companyWebsite?: string | null;
  briefSummary?: string | null;
  requireBriefSummary?: boolean;
} = {}) {
  const websiteError = getCompanyWebsiteError(companyWebsite);
  const briefError = getBriefSummaryError(briefSummary, { required: requireBriefSummary });
  return {
    companyWebsite: websiteError,
    briefSummary: briefError
  };
}
