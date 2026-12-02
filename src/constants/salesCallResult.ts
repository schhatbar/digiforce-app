export const CALL_RESULTS = [
  { value: "talked", label: "Talked" },
  { value: "not_talked", label: "Not talked" }
] as const;

export type CallResult = (typeof CALL_RESULTS)[number]["value"];

export function normalizeCallResult(value: string | null | undefined): CallResult | "" {
  const raw = value != null ? String(value).trim().toLowerCase().replace(/[\s-]+/g, "_") : "";
  if (raw === "talked") return "talked";
  if (raw === "not_talked") return "not_talked";
  return "";
}

export function formatCallResult(value: string | null | undefined): string {
  const key = normalizeCallResult(value);
  return CALL_RESULTS.find((row) => row.value === key)?.label || "";
}
