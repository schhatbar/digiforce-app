import type { AttendanceGeofenceSettings, GeofenceCheckResult } from "@api/attendanceApi";

const EARTH_RADIUS_METERS = 6_371_000;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

function computeEffectiveDistanceMeters(distanceMeters: number, accuracy?: number): number {
  const safeAcc = accuracy != null && accuracy > 0 ? accuracy : 0;
  return Math.max(0, distanceMeters - safeAcc);
}

function isValidCoordinate(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/** Offline fallback when /geofence-check is unreachable — mirrors backend haversine logic. */
export function computeGeofenceCheck(
  settings: AttendanceGeofenceSettings,
  params: { latitude: number; longitude: number; accuracy?: number }
): GeofenceCheckResult {
  const radiusMeters = settings.radiusMeters;
  const officeName = settings.officeName;

  if (!settings.enabled) {
    return {
      enabled: false,
      skipped: true,
      allowed: true,
      distanceMeters: null,
      effectiveDistanceMeters: null,
      radiusMeters,
      officeName,
      configured: settings.configured,
      accuracy: params.accuracy ?? null,
      branchId: settings.branchId ?? null,
      source: settings.source ?? "config"
    };
  }

  if (
    !settings.configured ||
    settings.latitude == null ||
    settings.longitude == null ||
    !isValidCoordinate(settings.latitude, settings.longitude)
  ) {
    return {
      enabled: true,
      skipped: false,
      configured: false,
      allowed: false,
      distanceMeters: null,
      effectiveDistanceMeters: null,
      radiusMeters,
      officeName,
      accuracy: params.accuracy ?? null,
      branchId: settings.branchId ?? null,
      source: settings.source ?? "config"
    };
  }

  if (!isValidCoordinate(params.latitude, params.longitude)) {
    throw new Error("Valid GPS coordinates are required.");
  }

  const distanceMeters = haversineDistanceMeters(
    params.latitude,
    params.longitude,
    settings.latitude,
    settings.longitude
  );

  if (!Number.isFinite(distanceMeters)) {
    throw new Error("Could not compute distance to office.");
  }

  const effectiveDistanceMeters = computeEffectiveDistanceMeters(
    distanceMeters,
    params.accuracy
  );
  const allowed = effectiveDistanceMeters <= radiusMeters;

  return {
    enabled: true,
    skipped: false,
    configured: true,
    allowed,
    distanceMeters: Math.round(distanceMeters * 10) / 10,
    effectiveDistanceMeters: Math.round(effectiveDistanceMeters * 10) / 10,
    radiusMeters,
    officeName,
    accuracy:
      params.accuracy != null && params.accuracy > 0
        ? Math.round(params.accuracy * 10) / 10
        : null,
    branchId: settings.branchId ?? null,
    source: settings.source ?? "config"
  };
}
