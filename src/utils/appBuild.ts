import { Platform } from "react-native";
import Constants from "expo-constants";

/**
 * Build number of the installed binary: Android versionCode / iOS CFBundleVersion.
 * Returns 0 when unknown (web, Expo Go), which disables the update gate.
 */
export function getInstalledBuildNumber(): number {
  if (Platform.OS === "web") return 0;
  const native = Number.parseInt(String(Constants.nativeBuildVersion ?? ""), 10);
  if (Number.isFinite(native) && native > 0) return native;
  const fromConfig =
    Platform.OS === "android"
      ? Constants.expoConfig?.android?.versionCode
      : Constants.expoConfig?.ios?.buildNumber;
  const parsed = Number.parseInt(String(fromConfig ?? ""), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}
