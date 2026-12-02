export const MEETING_PURPOSES = [
  { value: "renewal" as const, label: "Renewal" },
  { value: "upsell" as const, label: "Upsell" },
  { value: "wip" as const, label: "WIP" },
  { value: "feedback" as const, label: "Feedback" }
];

export const MEETING_PURPOSE_LABELS: Record<string, string> = {
  renewal: "Renewal",
  upsell: "Upsell",
  wip: "WIP",
  feedback: "Feedback"
};

export type MeetingPurposeValue = (typeof MEETING_PURPOSES)[number]["value"];

const PURPOSE_ALIASES: Record<string, MeetingPurposeValue> = {
  upsale: "upsell"
};

/** Canonical API/UI value. Maps the old `upsale` spelling to `upsell`. */
export function normalizeMeetingPurpose(value: string | null | undefined): MeetingPurposeValue | null {
  if (value == null || value === "") return null;
  const v = String(value).trim().toLowerCase();
  const canonical = PURPOSE_ALIASES[v] || v;
  return MEETING_PURPOSES.some(p => p.value === canonical) ? (canonical as MeetingPurposeValue) : null;
}

export function formatMeetingPurpose(value: string | null | undefined): string {
  const n = normalizeMeetingPurpose(value);
  return n ? MEETING_PURPOSE_LABELS[n] : "";
}
