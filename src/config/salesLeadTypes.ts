import type { LeadType } from "@types/domain";

/** Lead categories (extensible — keep in sync with backend/constants/salesLeadTypes.js). */
export const LEAD_TYPES: ReadonlyArray<{ code: LeadType; label: string }> = [
  { code: "call", label: "Call" },
  { code: "meeting", label: "Meeting" }
];

export const LEAD_TYPE_CODES = LEAD_TYPES.map(t => t.code);

export const DEFAULT_LEAD_TYPE: LeadType = "call";

const LABEL_TO_CODE = Object.fromEntries(
  LEAD_TYPES.map(t => [t.label.trim().toLowerCase(), t.code])
);

export function normalizeLeadType(raw: unknown): LeadType | null {
  if (raw == null || raw === "") return null;
  const s = String(raw).trim().toLowerCase().replace(/\s+/g, "_");
  if (LEAD_TYPE_CODES.includes(s as LeadType)) return s as LeadType;
  const fromLabel = LABEL_TO_CODE[String(raw).trim().toLowerCase()];
  return fromLabel ?? null;
}

export function formatLeadType(code: unknown): string {
  const c = code != null ? String(code) : "";
  const found = LEAD_TYPES.find(t => t.code === c);
  return found?.label ?? (c ? c : "—");
}

export function resolveLeadType(code: unknown): LeadType {
  return normalizeLeadType(code) ?? DEFAULT_LEAD_TYPE;
}
