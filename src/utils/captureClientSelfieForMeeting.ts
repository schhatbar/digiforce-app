import * as ImagePicker from "expo-image-picker";
import { Linking } from "react-native";

export type ClientSelfieCaptureResult =
  | { ok: true; uri: string; name: string; type: string }
  | { ok: false; cancelled?: boolean; message: string; openSettings?: boolean };

/**
 * Opens the camera for a mandatory selfie with the client before Complete meeting.
 * Gallery pick is intentionally not offered — proof must be taken live on site.
 */
export async function captureClientSelfieForMeeting(): Promise<ClientSelfieCaptureResult> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) {
    return {
      ok: false,
      message: perm.canAskAgain
        ? "Camera permission is required to take a selfie with the client."
        : "Camera permission is blocked. Enable it in Settings to complete the meeting.",
      openSettings: perm.canAskAgain === false
    };
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ["images"],
    allowsEditing: false,
    quality: 0.7,
    exif: false
  });

  if (result.canceled || !result.assets?.[0]?.uri) {
    return {
      ok: false,
      cancelled: true,
      message: "A selfie with the client is required to complete the meeting."
    };
  }

  const asset = result.assets[0];
  const uri = asset.uri;
  const mime = asset.mimeType || "image/jpeg";
  const ext =
    mime.includes("png") ? "png" : mime.includes("webp") ? "webp" : mime.includes("heic") ? "heic" : "jpg";

  return {
    ok: true,
    uri,
    name: asset.fileName || `client-selfie-${Date.now()}.${ext}`,
    type: mime
  };
}

export async function openCameraSettings(): Promise<void> {
  await Linking.openSettings();
}
