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
  { value: "other" as const, label: "Other" }
];

export function formatFollowUpType(type: string | null | undefined): string {
  const found = FOLLOW_UP_TYPES.find(x => x.value === type);
  return found?.label ?? "Other";
}

export function formatLeadDateTime(value: string | null | undefined): string {
  if (value == null || value === "") return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString();
}
