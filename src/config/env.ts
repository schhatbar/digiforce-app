const DEFAULT_API_BASE_URL = "https://api.digitological.com/api";

/** Expo injects EXPO_PUBLIC_* at build time. */
export function getApiBaseUrl(): string {
  const raw = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
  if (raw && raw.length > 0) {
    return raw.replace(/\/$/, "");
  }
  return DEFAULT_API_BASE_URL;
}
