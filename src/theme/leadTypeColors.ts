import type { LeadType } from "@types/domain";
import { DEFAULT_LEAD_TYPE } from "@config/salesLeadTypes";

const LEAD_TYPE_COLORS: Record<LeadType, { bg: string; text: string; border: string }> = {
  call: { bg: "#E0F2FE", text: "#075985", border: "#BAE6FD" },
  meeting: { bg: "#EDE9FE", text: "#5B21B6", border: "#DDD6FE" }
};

const FALLBACK = { bg: "#F1F5F9", text: "#334155", border: "#E2E8F0" };

export function getLeadTypeColor(type: LeadType | string | undefined | null) {
  const code = type != null && type !== "" ? String(type) : DEFAULT_LEAD_TYPE;
  return LEAD_TYPE_COLORS[code as LeadType] ?? FALLBACK;
}
