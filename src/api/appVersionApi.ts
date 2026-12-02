import { apiClient } from "./client";

export interface MobileAppVersionInfo {
  /** Builds below this must update before the app can be used (0 = no block). */
  minVersionCode: number;
  /** Newest released build (0 = unknown). Older builds get a dismissible prompt. */
  latestVersionCode: number;
  updateUrl: string | null;
  message: string | null;
}

/** Public endpoint, no login needed: GET /api/public/mobile-app/version */
export async function fetchMobileAppVersion(): Promise<MobileAppVersionInfo> {
  const response = await apiClient.get<{ data?: Partial<MobileAppVersionInfo> }>(
    "/public/mobile-app/version",
    { timeout: 8000 }
  );
  const data = response.data?.data ?? {};
  return {
    minVersionCode: Number(data.minVersionCode) || 0,
    latestVersionCode: Number(data.latestVersionCode) || 0,
    updateUrl: data.updateUrl ?? null,
    message: data.message ?? null
  };
}
