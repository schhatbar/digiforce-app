import type { MeetingMode } from "@types/domain";

export const MEETING_MODES: { value: MeetingMode; label: string }[] = [
  { value: "in_person", label: "In person" },
  { value: "online", label: "Online" }
];

export function formatMeetingMode(mode: MeetingMode | null | undefined): string {
  if (!mode) return "—";
  return MEETING_MODES.find(m => m.value === mode)?.label ?? mode;
}
