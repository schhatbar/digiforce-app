import { Platform } from "react-native";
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
    };

function resolveLocationAccuracy(): Location.Accuracy {
  return Platform.OS === "android" ? Location.Accuracy.BestForNavigation : Location.Accuracy.High;
}

export async function getAttendanceClockInLocation(): Promise<AttendanceLocationResult> {
  try {
    const servicesEnabled = await Location.hasServicesEnabledAsync();
    if (!servicesEnabled) {
      return {
        ok: false,
        code: "unavailable",
        message: "Location services are turned off. Enable GPS in your device settings."
      };
    }

    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== "granted") {
      return {
        ok: false,
        code: "denied",
        message: "Location permission is required for attendance punches. Allow location access for DigiForce in settings."
      };
    }

    const position = await Location.getCurrentPositionAsync({
      accuracy: resolveLocationAccuracy()
    });

    const latitude = position.coords.latitude;
    const longitude = position.coords.longitude;
    const accuracy = position.coords.accuracy;

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      !Number.isFinite(accuracy) ||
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
      capturedAt: new Date(position.timestamp).toISOString()
    };
  } catch (error) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : "Could not get your location. Try again.";
    return { ok: false, code: "unknown", message };
  }
}
