import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface AttendanceToday {
  clockedIn?: boolean;
  clockedOut?: boolean;
  clockInAt?: string | null;
  clockOutAt?: string | null;
}

export interface AttendanceDayRow {
  date: string;
  clockInAt?: string | null;
  clockOutAt?: string | null;
  totalMinutes?: number;
}

export async function getAttendanceToday(): Promise<AttendanceToday> {
  const response = await apiClient.get("/attendance/me/today");
  const data = unwrapApiData<Record<string, unknown>>(response.data);
  return {
    clockedIn: Boolean(data.clockedIn ?? data.clockInAt),
    clockedOut: Boolean(data.clockedOut ?? data.clockOutAt),
    clockInAt: data.clockInAt != null ? String(data.clockInAt) : null,
    clockOutAt: data.clockOutAt != null ? String(data.clockOutAt) : null
  };
}

export async function listMyAttendance(params?: {
  from?: string;
  to?: string;
}): Promise<AttendanceDayRow[]> {
  const response = await apiClient.get("/attendance/me", { params });
  const data = unwrapApiData<{ days?: unknown[] }>(response.data);
  return (data.days ?? []).map(row => {
    const r = row as Record<string, unknown>;
    return {
      date: String(r.date ?? r.dateBucket ?? ""),
      clockInAt: r.clockInAt != null ? String(r.clockInAt) : null,
      clockOutAt: r.clockOutAt != null ? String(r.clockOutAt) : null,
      totalMinutes: typeof r.totalMinutes === "number" ? r.totalMinutes : undefined
    };
  });
}

export async function clockIn(): Promise<void> {
  await apiClient.post("/attendance/me/clock-in", {});
}

export async function clockOut(): Promise<void> {
  await apiClient.post("/attendance/me/clock-out", {});
}
