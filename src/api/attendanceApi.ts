import axios from "axios";
import { apiClient, getApiErrorMessage } from "./client";
import { unwrapApiData } from "@utils/apiResponse";
import { computeGeofenceCheck } from "@utils/geofenceCheck";

export interface AttendanceToday {
  dateBucket?: string;
  timeZone?: string;
  clockedIn?: boolean;
  clockedOut?: boolean;
  onBreak?: boolean;
  clockInAt?: string | null;
  clockOutAt?: string | null;
  workedMinutes?: number;
  breakMinutes?: number;
  staleSessionsClosed?: number;
}

export interface AttendanceDayRow {
  date: string;
  clockInAt?: string | null;
  clockOutAt?: string | null;
  totalMinutes?: number;
  workedMinutes?: number;
}

export type AttendanceOfficeSource = "branch" | "config";

export interface AttendanceGeofenceSettings {
  enabled: boolean;
  officeName: string;
  latitude: number | null;
  longitude: number | null;
  radiusMeters: number;
  configured: boolean;
  branchId?: string | null;
  source?: AttendanceOfficeSource;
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
  branchId?: string | null;
  source?: AttendanceOfficeSource;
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
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  locationCapturedAt?: string;
}

export interface BreakPayload {
  dateBucket: string;
  time: string;
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  locationCapturedAt?: string;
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
    onBreak: Boolean(activeSegment?.onBreak),
    clockInAt: activeSegment?.clockInAt != null ? String(activeSegment.clockInAt) : null,
    clockOutAt: activeSegment?.clockOutAt != null ? String(activeSegment.clockOutAt) : null,
    workedMinutes:
      typeof dayTotals.workedMinutes === "number" ? dayTotals.workedMinutes : undefined,
    breakMinutes:
      typeof dayTotals.breakMinutes === "number" ? dayTotals.breakMinutes : undefined,
    staleSessionsClosed:
      typeof data.staleSessionsClosed === "number" ? data.staleSessionsClosed : 0
  };
}

export async function getGeofenceSettings(): Promise<AttendanceGeofenceSettings> {
  const response = await apiClient.get("/attendance/me/geofence-settings");
  const data = unwrapApiData<Record<string, unknown>>(response.data);
  return {
    enabled: Boolean(data.enabled),
    officeName: String(data.officeName ?? "Office"),
    latitude: Number.isFinite(Number(data.latitude)) ? Number(data.latitude) : null,
    longitude: Number.isFinite(Number(data.longitude)) ? Number(data.longitude) : null,
    radiusMeters: Number.isFinite(Number(data.radiusMeters)) ? Number(data.radiusMeters) : 100,
    configured: Boolean(data.configured),
    branchId: data.branchId != null ? String(data.branchId) : null,
    source: data.source === "branch" ? "branch" : "config"
  };
}

function mapGeofenceCheckResult(data: Record<string, unknown>): GeofenceCheckResult {
  return {
    enabled: data.enabled !== false,
    skipped: data.skipped === true,
    configured: data.configured !== false,
    allowed: Boolean(data.allowed),
    distanceMeters: typeof data.distanceMeters === "number" ? data.distanceMeters : null,
    effectiveDistanceMeters:
      typeof data.effectiveDistanceMeters === "number" ? data.effectiveDistanceMeters : null,
    radiusMeters: typeof data.radiusMeters === "number" ? data.radiusMeters : 100,
    officeName: String(data.officeName ?? "Office"),
    accuracy: typeof data.accuracy === "number" ? data.accuracy : null,
    branchId: data.branchId != null ? String(data.branchId) : null,
    source: data.source === "branch" ? "branch" : "config"
  };
}

/** Server-side distance check (source of truth). Falls back to local preview if API is unreachable. */
export async function checkGeofenceDistance(
  params: {
    latitude: number;
    longitude: number;
    accuracy?: number;
  },
  fallbackSettings?: AttendanceGeofenceSettings | null
): Promise<GeofenceCheckResult> {
  try {
    const response = await apiClient.get("/attendance/me/geofence-check", {
      params: {
        latitude: params.latitude,
        longitude: params.longitude,
        accuracy: params.accuracy
      }
    });
    const data = unwrapApiData<Record<string, unknown>>(response.data);
    return mapGeofenceCheckResult(data);
  } catch (error) {
    const hasApiResponse = axios.isAxiosError(error) && error.response != null;
    if (!hasApiResponse && fallbackSettings) {
      return computeGeofenceCheck(fallbackSettings, params);
    }
    throw new Error(getApiErrorMessage(error, "Could not check distance to office."));
  }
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
  await apiClient.post("/attendance/me/clock-in", buildPunchRequestBody(payload));
}

export async function clockOut(payload: ClockOutPayload): Promise<void> {
  await apiClient.post("/attendance/me/clock-out", buildPunchRequestBody(payload));
}

export async function startBreak(payload: BreakPayload): Promise<void> {
  await apiClient.post("/attendance/me/break/start", buildPunchRequestBody(payload));
}

export async function endBreak(payload: BreakPayload): Promise<void> {
  await apiClient.post("/attendance/me/break/end", buildPunchRequestBody(payload));
}

function buildPunchRequestBody(payload: {
  dateBucket: string;
  time: string;
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  locationCapturedAt?: string;
}): Record<string, unknown> {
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
  return body;
}

export function buildClockOutPayload(
  dateBucket: string,
  location?: { latitude: number; longitude: number; accuracy: number; capturedAt: string }
): ClockOutPayload {
  return buildPunchPayload(dateBucket, location);
}

export function buildBreakPayload(
  dateBucket: string,
  location?: { latitude: number; longitude: number; accuracy: number; capturedAt: string }
): BreakPayload {
  return buildPunchPayload(dateBucket, location);
}

export function buildClockInPayload(
  dateBucket: string,
  location?: { latitude: number; longitude: number; accuracy: number; capturedAt: string }
): ClockInPayload {
  return buildPunchPayload(dateBucket, location);
}

function buildPunchPayload(
  dateBucket: string,
  location?: { latitude: number; longitude: number; accuracy: number; capturedAt: string }
): {
  dateBucket: string;
  time: string;
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  locationCapturedAt?: string;
} {
  const base = { dateBucket, time: formatNowHHMM() };
  if (!location) return base;
  return {
    ...base,
    latitude: location.latitude,
    longitude: location.longitude,
    accuracy: location.accuracy,
    locationCapturedAt: new Date().toISOString()
  };
}

export { formatNowHHMM, isoToday };
