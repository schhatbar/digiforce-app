import { apiClient } from "./client";

export interface RegisterPushDeviceInput {
  expoPushToken: string;
  platform?: "ios" | "android" | "unknown";
  deviceName?: string;
}

export async function registerPushDevice(input: RegisterPushDeviceInput): Promise<void> {
  await apiClient.post("/push-devices/register", input);
}

export async function unregisterPushDevice(expoPushToken: string): Promise<void> {
  await apiClient.post("/push-devices/unregister", { expoPushToken });
}
