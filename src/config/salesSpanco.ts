import type { SpancoStage } from "@types/domain";

export const SPANCO_STAGES: SpancoStage[] = [
  "SUSPECT",
  "PROSPECT",
  "APPROACH",
  "NEGOTIATION",
  "CLOSURE",
  "ORDER_WON",
  "ORDER_LOST"
];

export const STAGE_LABELS: Record<SpancoStage, string> = {
  SUSPECT: "Suspect",
  PROSPECT: "Prospect",
  APPROACH: "Approach",
  NEGOTIATION: "Negotiation",
  CLOSURE: "Closure",
  ORDER_WON: "Order-Won",
  ORDER_LOST: "Order-Lost"
};

export const FOLLOW_UP_TYPES = [
  { value: "call" as const, label: "Call" },
  { value: "meeting" as const, label: "Meeting" },
  { value: "online_meeting" as const, label: "Online meeting" },
  /** Stored as `other`; shown as General (matches web). */
  { value: "other" as const, label: "General" }
];

const EXTRA_TYPE_LABELS: Record<string, string> = {
  feedback: "Feedback",
  tbro: "TBRO"
};

export function formatFollowUpType(type: string | null | undefined): string {
  const found = FOLLOW_UP_TYPES.find(x => x.value === type);
  if (found) return found.label;
  if (type && EXTRA_TYPE_LABELS[type]) return EXTRA_TYPE_LABELS[type];
  return "General";
}

/** Field label for the free-text activity notes (always "Description"). */
export function followUpUpdateLabel(_type?: string | null): string {
  return "Description";
}

export const HISTORY_FOLLOW_UP_TYPE_FILTERS = [
  ...FOLLOW_UP_TYPES.map(t => ({
    id: t.value,
    label: t.label
  })),
  { id: "tbro", label: "TBRO" }
];

export function formatLeadDateTime(value: string | null | undefined): string {
  if (value == null || value === "") return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString();
}
