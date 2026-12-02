import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export type AppNotification = {
  _id: string;
  type: string;
  title: string;
  body?: string;
  referenceId?: string | null;
  referenceModel?: string | null;
  meta?: Record<string, unknown> | null;
  isRead: boolean;
  createdAt?: string;
};

export type NotificationsListData = {
  items: AppNotification[];
  unread: number;
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

function toCount(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(0, Math.floor(value));
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return Math.max(0, Math.floor(parsed));
  }
  return null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function mapNotification(raw: unknown): AppNotification | null {
  const row = asRecord(raw);
  if (!row) return null;
  const id = row._id != null ? String(row._id) : "";
  if (!id) return null;
  return {
    _id: id,
    type: String(row.type ?? ""),
    title: String(row.title ?? "Notification"),
    body: row.body != null ? String(row.body) : "",
    referenceId: row.referenceId != null ? String(row.referenceId) : null,
    referenceModel: row.referenceModel != null ? String(row.referenceModel) : null,
    meta: asRecord(row.meta),
    isRead: Boolean(row.isRead),
    createdAt: row.createdAt != null ? String(row.createdAt) : undefined
  };
}

export async function listMyNotifications(params?: {
  unreadOnly?: boolean;
  page?: number;
  limit?: number;
}): Promise<NotificationsListData> {
  const response = await apiClient.get("/notifications", {
    params: {
      unreadOnly: params?.unreadOnly === true ? "true" : undefined,
      page: params?.page ?? 1,
      limit: params?.limit ?? 100
    }
  });
  const data = unwrapApiData<Record<string, unknown>>(response.data);
  const items = Array.isArray(data.items)
    ? data.items.map(mapNotification).filter((n): n is AppNotification => n != null)
    : [];
  const pagination = asRecord(data.pagination) ?? {};
  const unreadFromItems = items.filter(n => !n.isRead).length;
  const unread = toCount(data.unread) ?? unreadFromItems;
  return {
    items,
    unread: Math.max(unread, unreadFromItems),
    pagination: {
      total: typeof pagination.total === "number" ? pagination.total : items.length,
      page: typeof pagination.page === "number" ? pagination.page : 1,
      limit: typeof pagination.limit === "number" ? pagination.limit : items.length,
      totalPages: typeof pagination.totalPages === "number" ? pagination.totalPages : 1
    }
  };
}

export async function markNotificationRead(id: string): Promise<void> {
  await apiClient.post(`/notifications/${id}/read`);
}

export async function markAllNotificationsRead(): Promise<void> {
  await apiClient.post("/notifications/read-all");
}
