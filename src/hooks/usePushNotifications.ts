import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { registerPushDevice, unregisterPushDevice } from "@api/pushApi";
import { navigateToLeadFromNotification } from "@navigation/navigationRef";
import { canRegisterRemotePush } from "@utils/pushNotificationEnv";

function getNotificationLeadId(data: unknown): string | null {
  if (data == null || typeof data !== "object") return null;
  const record = data as Record<string, unknown>;
  const leadId = record.leadId;
  const id = leadId != null ? String(leadId) : null;
  if (record.type === "lead_offer_pending") {
    // Blocking overlay polls the pending offer; do not jump to lead detail.
    return null;
  }
  if (record.type === "lead_offer_assigned" && id) return id;
  if (record.type !== "sales_lead_follow_up") return null;
  return id;
}

async function resolveExpoPushToken(
  Notifications: typeof import("expo-notifications")
): Promise<string | null> {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== "granted") return null;

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId ??
    null;
  if (!projectId) return null;

  const tokenResult = await Notifications.getExpoPushTokenAsync({ projectId });
  return tokenResult.data ?? null;
}

/**
 * Registers Expo push token on development/production builds only.
 * Skipped in Expo Go (remote push removed in SDK 53+) so the app does not crash.
 */
export function usePushNotifications(enabled: boolean): void {
  const registeredTokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (!enabled || !canRegisterRemotePush()) return undefined;

    let cancelled = false;
    let responseSub: { remove: () => void } | null = null;

    const setup = async () => {
      try {
        const Notifications = await import("expo-notifications");

        Notifications.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowAlert: true,
            shouldPlaySound: true,
            shouldSetBadge: true,
            shouldShowBanner: true,
            shouldShowList: true
          })
        });

        if (Platform.OS === "android") {
          await Notifications.setNotificationChannelAsync("sales-follow-ups", {
            name: "Sales follow-ups",
            importance: Notifications.AndroidImportance.HIGH,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: "#047857"
          });
        }

        const token = await resolveExpoPushToken(Notifications);
        if (!token || cancelled) return;

        await registerPushDevice({
          expoPushToken: token,
          platform:
            Platform.OS === "ios" ? "ios" : Platform.OS === "android" ? "android" : "unknown",
          deviceName: Device.modelName ?? undefined
        });
        registeredTokenRef.current = token;

        const handleResponse = (response: import("expo-notifications").NotificationResponse | null) => {
          if (response == null) return;
          const leadId = getNotificationLeadId(response.notification.request.content.data);
          if (leadId) navigateToLeadFromNotification(leadId);
        };

        responseSub = Notifications.addNotificationResponseReceivedListener(handleResponse);
        const last = await Notifications.getLastNotificationResponseAsync();
        handleResponse(last);
      } catch {
        // Dev build misconfiguration, denied permission, etc.
      }
    };

    void setup();

    return () => {
      cancelled = true;
      responseSub?.remove();
      const token = registeredTokenRef.current;
      registeredTokenRef.current = null;
      if (token) {
        void unregisterPushDevice(token).catch(() => undefined);
      }
    };
  }, [enabled]);
}
