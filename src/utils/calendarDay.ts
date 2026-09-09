/** Matches backend default in `backend/utils/appTimezone.js`. */
export const DEFAULT_APP_TIMEZONE = "Asia/Kolkata";

const DATE_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Calendar day key (YYYY-MM-DD) in org timezone — handles date-only strings without UTC drift. */
export function calendarDayKey(
  dateValue: string | Date | null | undefined,
  timeZone: string = DEFAULT_APP_TIMEZONE
): string | null {
  if (dateValue == null || dateValue === "") return null;

  if (typeof dateValue === "string") {
    const trimmed = dateValue.trim();
    const dateOnly = trimmed.match(DATE_ONLY_RE);
    if (dateOnly) return trimmed.slice(0, 10);
  }

  const d = dateValue instanceof Date ? dateValue : new Date(dateValue);
  if (Number.isNaN(d.getTime())) return null;
  return dayKeyInTz(d, timeZone);
}

export function dayKeyInTz(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  const year = parts.find(p => p.type === "year")?.value ?? "";
  const month = parts.find(p => p.type === "month")?.value ?? "";
  const day = parts.find(p => p.type === "day")?.value ?? "";
  return `${year}-${month}-${day}`;
}

export function isCalendarDateBeforeToday(
  dateValue: string | Date | null | undefined,
  timeZone: string = DEFAULT_APP_TIMEZONE
): boolean {
  const key = calendarDayKey(dateValue, timeZone);
  if (!key) return false;
  const today = dayKeyInTz(new Date(), timeZone);
  return key < today;
}

export function isCalendarDateTodayOrLater(
  dateValue: string | Date | null | undefined,
  timeZone: string = DEFAULT_APP_TIMEZONE
): boolean {
  const key = calendarDayKey(dateValue, timeZone);
  if (!key) return false;
  const today = dayKeyInTz(new Date(), timeZone);
  return key >= today;
}

export function getCalendarDayBucket(
  dateValue: string | Date | null | undefined,
  timeZone: string = DEFAULT_APP_TIMEZONE
): "past" | "today" | "future" | null {
  const key = calendarDayKey(dateValue, timeZone);
  if (!key) return null;
  const today = dayKeyInTz(new Date(), timeZone);
  if (key < today) return "past";
  if (key === today) return "today";
  return "future";
}
