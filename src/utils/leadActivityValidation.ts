import { getCompanyWebsiteError } from "./websiteValidation";

export const BRIEF_SUMMARY_MIN_LENGTH = 150;

export function getBriefSummaryError(
  value: string | null | undefined,
  { required = false }: { required?: boolean } = {}
): string | null {
  const text = value != null ? String(value).trim() : "";
  if (!text) {
    return required ? "Brief summary of discussion is required" : null;
  }
  if (text.length < BRIEF_SUMMARY_MIN_LENGTH) {
    return `Brief summary must be at least ${BRIEF_SUMMARY_MIN_LENGTH} characters (${text.length}/${BRIEF_SUMMARY_MIN_LENGTH})`;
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
