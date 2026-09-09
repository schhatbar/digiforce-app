import { getCompanyWebsiteError } from "./websiteValidation";

export const BRIEF_SUMMARY_MIN_LENGTH = 200;
export const CALLING_FEEDBACK_MIN_LENGTH = 200;
export const FOLLOW_UP_NOTES_MIN_LENGTH = 200;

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
  if (text.length < CALLING_FEEDBACK_MIN_LENGTH) {
    return `Calling feedback must be at least ${CALLING_FEEDBACK_MIN_LENGTH} characters (${text.length}/${CALLING_FEEDBACK_MIN_LENGTH})`;
  }
  return null;
}

export function getFollowUpNotesError(
  value: string | null | undefined,
  { required = true }: { required?: boolean } = {}
): string | null {
  const text = value != null ? String(value).trim() : "";
  if (!text) {
    return required ? "Follow-up update is required" : null;
  }
  if (text.length < FOLLOW_UP_NOTES_MIN_LENGTH) {
    return `Follow-up update must be at least ${FOLLOW_UP_NOTES_MIN_LENGTH} characters (${text.length}/${FOLLOW_UP_NOTES_MIN_LENGTH})`;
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
