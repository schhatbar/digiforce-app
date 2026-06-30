import Constants from "expo-constants";
import * as Device from "expo-device";
import { Platform } from "react-native";

/** Expo Go (SDK 53+) cannot receive remote push — use a development build. */
export function isExpoGo(): boolean {
  return Constants.executionEnvironment === "storeClient";
}

export function canRegisterRemotePush(): boolean {
  if (Platform.OS === "web") return false;
  if (!Device.isDevice) return false;
  if (isExpoGo()) return false;
  return true;
}
