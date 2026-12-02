import { Platform } from "react-native";
import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import * as SecureStore from "expo-secure-store";
import {
  ACTIVE_MEETING_FOLLOW_UP_KEY,
  MEETING_LOCATION_TASK
} from "@constants/meetingVisit";
import { getApiBaseUrl } from "@config/env";
import { getAuthToken } from "@utils/tokenStorage";

export type MeetingGpsPoint = {
  latitude: number;
  longitude: number;
  accuracy: number;
  capturedAt: string;
};

function resolveLocationAccuracy(): Location.Accuracy {
  return Platform.OS === "android" ? Location.Accuracy.Balanced : Location.Accuracy.High;
}

async function uploadPings(followUpId: string, points: MeetingGpsPoint[]): Promise<void> {
  if (!followUpId || points.length === 0) return;
  const token = await getAuthToken();
  if (!token) return;
  const res = await fetch(`${getApiBaseUrl()}/sales/follow-ups/${followUpId}/location-pings`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "X-DigiForce-Client": "mobile"
    },
    body: JSON.stringify({ points })
  });
  if (res.status === 409) {
    await stopMeetingLocationRecording();
  }
}

function mapLocation(loc: Location.LocationObject): MeetingGpsPoint | null {
  const { latitude, longitude, accuracy } = loc.coords;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  const acc = accuracy != null && Number.isFinite(accuracy) && accuracy > 0 ? accuracy : null;
  if (acc == null || acc > 500) return null;
  return {
    latitude,
    longitude,
    accuracy: acc,
    capturedAt: new Date(loc.timestamp || Date.now()).toISOString()
  };
}

TaskManager.defineTask(MEETING_LOCATION_TASK, async ({ data, error }) => {
  if (error) return;
  const locations = (data as { locations?: Location.LocationObject[] } | undefined)?.locations ?? [];
  const followUpId =
    Platform.OS === "web" ? null : await SecureStore.getItemAsync(ACTIVE_MEETING_FOLLOW_UP_KEY);
  if (!followUpId) return;
  const points = locations.map(mapLocation).filter((p): p is MeetingGpsPoint => p != null);
  try {
    await uploadPings(followUpId, points);
  } catch {
    /* next tick retries */
  }
});

export async function startMeetingLocationRecording(followUpId: string): Promise<void> {
  if (Platform.OS === "web") return;
  await SecureStore.setItemAsync(ACTIVE_MEETING_FOLLOW_UP_KEY, followUpId);
  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== Location.PermissionStatus.GRANTED) return;
  try {
    await Location.requestBackgroundPermissionsAsync();
  } catch {
    /* foreground watch still works */
  }
  const started = await Location.hasStartedLocationUpdatesAsync(MEETING_LOCATION_TASK).catch(() => false);
  if (started) return;
  await Location.startLocationUpdatesAsync(MEETING_LOCATION_TASK, {
    accuracy: resolveLocationAccuracy(),
    timeInterval: 30_000,
    distanceInterval: 25,
    pausesUpdatesAutomatically: false,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: "DigiForce meeting",
      notificationBody: "Recording meeting location — tap Complete meeting when you finish."
    }
  });
}

export async function stopMeetingLocationRecording(): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    const started = await Location.hasStartedLocationUpdatesAsync(MEETING_LOCATION_TASK);
    if (started) {
      await Location.stopLocationUpdatesAsync(MEETING_LOCATION_TASK);
    }
  } catch {
    /* already stopped */
  }
  try {
    await SecureStore.deleteItemAsync(ACTIVE_MEETING_FOLLOW_UP_KEY);
  } catch {
    /* ignore */
  }
}

export async function getActiveMeetingFollowUpId(): Promise<string | null> {
  if (Platform.OS === "web") return null;
  return SecureStore.getItemAsync(ACTIVE_MEETING_FOLLOW_UP_KEY);
}
