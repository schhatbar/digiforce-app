import { calendarDayKey, DEFAULT_APP_TIMEZONE } from "@utils/calendarDay";
import { formatDateIso } from "@utils/dateFormat";

export type NotificationTimeGroupId = "today" | "yesterday" | "week" | "earlier";

export type NotificationTimeGroup<T> = {
  id: NotificationTimeGroupId;
  label: string;
  items: T[];
};

const GROUP_ORDER: NotificationTimeGroupId[] = ["today", "yesterday", "week", "earlier"];
const GROUP_LABEL: Record<NotificationTimeGroupId, string> = {
  today: "Today",
  yesterday: "Yesterday",
  week: "This week",
  earlier: "Earlier"
};

function addCalendarDays(dayKey: string, delta: number): string {
  const [year, month, day] = dayKey.split("-").map(Number);
  const next = new Date(year, (month || 1) - 1, (day || 1) + delta);
  return formatDateIso(next);
}

function groupIdForDay(dayKey: string | null, todayKey: string): NotificationTimeGroupId {
  if (!dayKey) return "earlier";
  if (dayKey === todayKey) return "today";
  if (dayKey === addCalendarDays(todayKey, -1)) return "yesterday";
  const weekStart = addCalendarDays(todayKey, -6);
  if (dayKey >= weekStart && dayKey < todayKey) return "week";
  return "earlier";
}

export function groupItemsByNotificationDay<T>(
  items: T[],
  getCreatedAt: (item: T) => string | Date | null | undefined
): NotificationTimeGroup<T>[] {
  const todayKey = calendarDayKey(new Date(), DEFAULT_APP_TIMEZONE) ?? formatDateIso(new Date());
  const buckets: Record<NotificationTimeGroupId, T[]> = {
    today: [],
    yesterday: [],
    week: [],
    earlier: []
  };
  items.forEach(item => {
    const dayKey = calendarDayKey(getCreatedAt(item), DEFAULT_APP_TIMEZONE);
    buckets[groupIdForDay(dayKey, todayKey)].push(item);
  });
  return GROUP_ORDER.filter(id => buckets[id].length > 0).map(id => ({
    id,
    label: GROUP_LABEL[id],
    items: buckets[id]
  }));
}
