import { apiClient } from "./client";
import type { PortalOverviewStats } from "@types/portalOverview";
import { unwrapApiData } from "@utils/apiResponse";

export async function getPortalOverviewStats(): Promise<PortalOverviewStats> {
  const response = await apiClient.get("/portal-overview/stats");
  return unwrapApiData<PortalOverviewStats>(response.data);
}
