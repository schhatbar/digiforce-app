import { Alert, Linking, Platform, Share } from "react-native";

function normalizePhone(phone: string): string {
  return phone.trim().replace(/\s+/g, "");
}

/** Opens a system-style chooser for call, SMS, and share actions. */
export function openPhoneContactActions(phone: string): void {
  const number = normalizePhone(phone);
  if (!number || number === "—") {
    return;
  }

  Alert.alert(
    phone.trim(),
    Platform.OS === "android" ? undefined : "Choose an action",
    [
      {
        text: "Call",
        onPress: () => {
          void Linking.openURL(`tel:${number}`);
        }
      },
      {
        text: "Send message",
        onPress: () => {
          void Linking.openURL(`sms:${number}`);
        }
      },
      {
        text: "Share",
        onPress: () => {
          void Share.share(
            Platform.OS === "android"
              ? { message: number }
              : { message: number, title: number }
          );
        }
      },
      { text: "Cancel", style: "cancel" }
    ],
    { cancelable: true }
  );
}
