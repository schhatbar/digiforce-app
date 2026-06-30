const REF_LABEL_KEYS = ["name", "title", "label", "companyName", "fullName", "email", "code"] as const;

export function displayText(value: unknown, fallback = "—"): string {
  if (value == null || value === "") return fallback;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed !== "" ? trimmed : fallback;
  }
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    for (const key of REF_LABEL_KEYS) {
      const nested = record[key];
      if (typeof nested === "string" && nested.trim() !== "") return nested.trim();
    }
    return fallback;
  }
  return fallback;
}

export function displayRef(value: unknown): string | undefined {
  const text = displayText(value, "");
  return text !== "" && text !== "—" ? text : undefined;
}

export function formatStatusLabel(key: string): string {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/_/g, " ")
    .replace(/\b\w/g, c => c.toUpperCase())
    .trim();
}

export function displayCountMap(map: Record<string, number> | undefined | null): Array<{
  key: string;
  label: string;
  count: number;
}> {
  if (map == null) return [];
  return Object.entries(map).map(([key, count]) => ({
    key,
    label: formatStatusLabel(key),
    count: Number.isFinite(count) ? count : 0
  }));
}
