export const DEFAULT_VALIDITY_DAYS = 30;

export function addDaysToIsoDate(days: number, anchor: Date = new Date()): string {
  const n = Math.max(1, Math.floor(Number(days) || DEFAULT_VALIDITY_DAYS));
  const d = new Date(anchor.getTime());
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function isoDateFromApiDate(value: unknown): string {
  if (value == null || value === "") return "";
  const d = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export function minValidUntilIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}
