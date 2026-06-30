import React from "react";
import { useAuth } from "@hooks/useAuth";
import { usePushNotifications } from "@hooks/usePushNotifications";

/** Registers Expo push token after login and wires notification taps to lead detail. */
export const PushNotificationRegistrar: React.FC = () => {
  const { user } = useAuth();
  usePushNotifications(user != null);
  return null;
};
