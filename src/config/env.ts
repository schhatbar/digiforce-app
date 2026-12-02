/** Beta / staging DigiForce API (dev.digitological.com). */
const BETA_API_BASE_URL = "https://dev.digitological.com/api";

/** Production DigiForce API. Used by EAS production builds via EXPO_PUBLIC_API_BASE_URL. */
const PRODUCTION_API_BASE_URL = "https://api.digitological.com/api";

/**
 * Expo injects EXPO_PUBLIC_* at build / Metro start time.
 * Local `expo start` (__DEV__) defaults to beta when the env var is unset.
 * Release builds without an explicit URL keep production as the safe fallback.
 */
export function getApiBaseUrl(): string {
  const raw = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
  if (raw && raw.length > 0) {
    return raw.replace(/\/$/, "");
  }
  return __DEV__ ? BETA_API_BASE_URL : PRODUCTION_API_BASE_URL;
}
