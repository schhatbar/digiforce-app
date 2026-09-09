import { Linking, Platform } from "react-native";
import * as Location from "expo-location";

export type AttendanceLocationResult =
  | {
      ok: true;
      latitude: number;
      longitude: number;
      accuracy: number;
      capturedAt: string;
    }
  | {
      ok: false;
      code: "denied" | "unavailable" | "timeout" | "unknown";
      message: string;
      /** False when the OS will not show the permission dialog again — open Settings. */
      canAskAgain?: boolean;
    };

export type AttendanceLocationPermissionResult = {
  granted: boolean;
  canAskAgain: boolean;
  message?: string;
};

function resolveLocationAccuracy(): Location.Accuracy {
  return Platform.OS === "android" ? Location.Accuracy.BestForNavigation : Location.Accuracy.High;
}

const PERMISSION_DENIED_MESSAGE =
  "Location permission is required for attendance punches. Allow location access for DigiForce (While using the app).";

const PERMISSION_BLOCKED_MESSAGE =
  "Location access was denied. Open Settings → DigiForce → Permissions → Location, and choose Allow only while using the app.";

/**
 * Ensure foreground location is granted permanently for DigiForce (until the user revokes it).
 * Requests the system dialog when possible; if permanently denied, directs the user to Settings.
 */
export async function ensureAttendanceLocationPermission(): Promise<AttendanceLocationPermissionResult> {
  try {
    const servicesEnabled = await Location.hasServicesEnabledAsync();
    if (!servicesEnabled) {
      return {
        granted: false,
        canAskAgain: false,
        message: "Location services are turned off. Enable GPS in your device settings."
      };
    }

    let { status, canAskAgain } = await Location.getForegroundPermissionsAsync();

    if (status === Location.PermissionStatus.GRANTED) {
      return { granted: true, canAskAgain: true };
    }

    // Ask once (or again if the OS still allows). After grant, OS keeps it until revoked.
    if (status === Location.PermissionStatus.UNDETERMINED || canAskAgain !== false) {
      const requested = await Location.requestForegroundPermissionsAsync();
      status = requested.status;
      canAskAgain = requested.canAskAgain;
    }

    if (status === Location.PermissionStatus.GRANTED) {
      return { granted: true, canAskAgain: true };
    }

    return {
      granted: false,
      canAskAgain: canAskAgain !== false,
      message: canAskAgain === false ? PERMISSION_BLOCKED_MESSAGE : PERMISSION_DENIED_MESSAGE
    };
  } catch (error) {
    return {
      granted: false,
      canAskAgain: true,
      message:
        error instanceof Error && error.message
          ? error.message
          : "Could not request location permission. Try again."
    };
  }
}

/** Opens OS app settings so the user can allow Location permanently for DigiForce. */
export async function openAttendanceLocationSettings(): Promise<void> {
  await Linking.openSettings();
}

export async function getAttendanceClockInLocation(): Promise<AttendanceLocationResult> {
  try {
    const permission = await ensureAttendanceLocationPermission();
    if (!permission.granted) {
      return {
        ok: false,
        code: "denied",
        message: permission.message || PERMISSION_DENIED_MESSAGE,
        canAskAgain: permission.canAskAgain
      };
    }

    const position = await Location.getCurrentPositionAsync({
      accuracy: resolveLocationAccuracy()
    });

    const latitude = position.coords.latitude;
    const longitude = position.coords.longitude;
    const accuracy =
      position.coords.accuracy != null && Number.isFinite(position.coords.accuracy)
        ? position.coords.accuracy
        : null;

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      accuracy == null ||
      accuracy <= 0
    ) {
      return {
        ok: false,
        code: "unavailable",
        message: "Could not read GPS coordinates. Try again in an open area."
      };
    }

    return {
      ok: true,
      latitude,
      longitude,
      accuracy,
      capturedAt: new Date().toISOString()
    };
  } catch (error) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : "Could not get your location. Try again.";
    return { ok: false, code: "unknown", message };
  }
}
