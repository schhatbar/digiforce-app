/** Calendar date as YYYY-MM-DD (local). */
export function formatDateIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** ISO datetime string for API (local components as UTC calendar fields). */
export function formatDateTimeIso(date: Date): string {
  return `${formatDateIso(date)}T${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}:00.000Z`;
}
