import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export async function getAnalyticsSummary(): Promise<Record<string, unknown>> {
  const response = await apiClient.get("/analytics/summary");
  return unwrapApiData<Record<string, unknown>>(response.data);
}

export async function getUserActivitySummary(params?: {
  from?: string;
  to?: string;
}): Promise<Record<string, unknown>> {
  const response = await apiClient.get("/user-activity/summary", { params });
  return unwrapApiData<Record<string, unknown>>(response.data);
}

export async function getLeaveReportsSummary(params?: {
  year?: number;
}): Promise<Record<string, unknown>> {
  const response = await apiClient.get("/leaves/reports/summary", { params });
  return unwrapApiData<Record<string, unknown>>(response.data);
}
