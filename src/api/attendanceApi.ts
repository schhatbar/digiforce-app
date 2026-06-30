import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";
import { computeGeofenceCheck } from "@utils/geofenceCheck";

export interface AttendanceToday {
  dateBucket?: string;
  timeZone?: string;
  clockedIn?: boolean;
  clockedOut?: boolean;
  clockInAt?: string | null;
  clockOutAt?: string | null;
  workedMinutes?: number;
}

export interface AttendanceDayRow {
  date: string;
  clockInAt?: string | null;
  clockOutAt?: string | null;
  totalMinutes?: number;
  workedMinutes?: number;
}

export interface AttendanceGeofenceSettings {
  enabled: boolean;
  officeName: string;
  latitude: number | null;
  longitude: number | null;
  radiusMeters: number;
  configured: boolean;
}

export interface GeofenceCheckResult {
  enabled: boolean;
  skipped?: boolean;
  configured?: boolean;
  allowed: boolean;
  distanceMeters: number | null;
  effectiveDistanceMeters: number | null;
  radiusMeters: number;
  officeName: string;
  accuracy?: number | null;
}

export interface ClockInPayload {
  dateBucket: string;
  time: string;
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  locationCapturedAt?: string;
}

export interface ClockOutPayload {
  dateBucket: string;
  time: string;
}

function formatNowHHMM(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function isoDateDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function isoToday(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatIsoTime(value: unknown): string | null {
  if (value == null || value === "") return null;
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export async function getAttendanceToday(): Promise<AttendanceToday> {
  const response = await apiClient.get("/attendance/me/today");
  const data = unwrapApiData<Record<string, unknown>>(response.data);
  const activeSegment = data.activeSegment as Record<string, unknown> | null | undefined;
  const dayTotals = (data.dayTotals as Record<string, unknown> | undefined) ?? {};
  const clockedIn = Boolean(activeSegment && activeSegment.clockOutAt == null);
  return {
    dateBucket: data.dateBucket != null ? String(data.dateBucket) : undefined,
    timeZone: data.timeZone != null ? String(data.timeZone) : undefined,
    clockedIn,
    clockedOut: !clockedIn && Boolean(data.segments),
    clockInAt: activeSegment?.clockInAt != null ? String(activeSegment.clockInAt) : null,
    clockOutAt: activeSegment?.clockOutAt != null ? String(activeSegment.clockOutAt) : null,
    workedMinutes:
      typeof dayTotals.workedMinutes === "number" ? dayTotals.workedMinutes : undefined
  };
}

export async function getGeofenceSettings(): Promise<AttendanceGeofenceSettings> {
  const response = await apiClient.get("/attendance/me/geofence-settings");
  const data = unwrapApiData<Record<string, unknown>>(response.data);
  return {
    enabled: Boolean(data.enabled),
    officeName: String(data.officeName ?? "Office"),
    latitude: typeof data.latitude === "number" ? data.latitude : null,
    longitude: typeof data.longitude === "number" ? data.longitude : null,
    radiusMeters: typeof data.radiusMeters === "number" ? data.radiusMeters : 100,
    configured: Boolean(data.configured)
  };
}

export async function checkGeofenceDistance(
  settings: AttendanceGeofenceSettings,
  params: {
    latitude: number;
    longitude: number;
    accuracy?: number;
  }
): Promise<GeofenceCheckResult> {
  return computeGeofenceCheck(settings, params);
}

export async function listMyAttendance(params?: {
  from?: string;
  to?: string;
}): Promise<AttendanceDayRow[]> {
  const from = params?.from ?? isoDateDaysAgo(30);
  const to = params?.to ?? isoToday();
  const response = await apiClient.get("/attendance/me", { params: { from, to } });
  const data = unwrapApiData<{ days?: unknown[] }>(response.data);
  return (data.days ?? []).map(row => {
    const r = row as Record<string, unknown>;
    const clockInRaw = r.firstClockInAt ?? r.clockInAt;
    const clockOutRaw = r.lastClockOutAt ?? r.clockOutAt;
    return {
      date: String(r.dateBucket ?? r.date ?? ""),
      clockInAt: formatIsoTime(clockInRaw),
      clockOutAt: formatIsoTime(clockOutRaw),
      totalMinutes: typeof r.totalMinutes === "number" ? r.totalMinutes : undefined,
      workedMinutes: typeof r.workedMinutes === "number" ? r.workedMinutes : undefined
    };
  });
}

export async function clockIn(payload: ClockInPayload): Promise<void> {
  const body: Record<string, unknown> = {
    dateBucket: payload.dateBucket,
    time: payload.time,
    isManual: false,
    reason: ""
  };
  if (
    payload.latitude != null &&
    payload.longitude != null &&
    payload.accuracy != null &&
    payload.locationCapturedAt
  ) {
    body.latitude = payload.latitude;
    body.longitude = payload.longitude;
    body.accuracy = payload.accuracy;
    body.locationCapturedAt = payload.locationCapturedAt;
  }
  await apiClient.post("/attendance/me/clock-in", body);
}

export async function clockOut(payload: ClockOutPayload): Promise<void> {
  await apiClient.post("/attendance/me/clock-out", {
    dateBucket: payload.dateBucket,
    time: payload.time,
    isManual: false,
    reason: ""
  });
}

export function buildClockOutPayload(dateBucket: string): ClockOutPayload {
  return { dateBucket, time: formatNowHHMM() };
}

export function buildClockInPayload(
  dateBucket: string,
  location?: { latitude: number; longitude: number; accuracy: number; capturedAt: string }
): ClockInPayload {
  const base = { dateBucket, time: formatNowHHMM() };
  if (!location) return base;
  return {
    ...base,
    latitude: location.latitude,
    longitude: location.longitude,
    accuracy: location.accuracy,
    locationCapturedAt: location.capturedAt
  };
}

export { formatNowHHMM, isoToday };
