import { Linking, Platform } from "react-native";
import * as Location from "expo-location";

export type MeetingLocationResult =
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
      canAskAgain?: boolean;
    };

function resolveLocationAccuracy(): Location.Accuracy {
  return Platform.OS === "android" ? Location.Accuracy.BestForNavigation : Location.Accuracy.High;
}

const PERMISSION_DENIED_MESSAGE =
  "Location permission is required to start and complete in-person meetings. Allow location access for DigiForce.";

export async function openMeetingLocationSettings(): Promise<void> {
  await Linking.openSettings();
}

export async function getMeetingVisitLocation(): Promise<MeetingLocationResult> {
  try {
    const servicesEnabled = await Location.hasServicesEnabledAsync();
    if (!servicesEnabled) {
      return {
        ok: false,
        code: "unavailable",
        message: "Location services are turned off. Enable GPS in your device settings."
      };
    }

    let { status, canAskAgain } = await Location.getForegroundPermissionsAsync();
    if (status !== Location.PermissionStatus.GRANTED) {
      const requested = await Location.requestForegroundPermissionsAsync();
      status = requested.status;
      canAskAgain = requested.canAskAgain;
    }
    if (status !== Location.PermissionStatus.GRANTED) {
      return {
        ok: false,
        code: "denied",
        message: PERMISSION_DENIED_MESSAGE,
        canAskAgain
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
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || accuracy == null || accuracy <= 0) {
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
      error instanceof Error && error.message ? error.message : "Could not get your location. Try again.";
    return { ok: false, code: "unknown", message };
  }
}
