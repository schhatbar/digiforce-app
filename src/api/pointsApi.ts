import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface PointsSummary {
  total: number;
  byMonth: Array<{ monthKey: string; total: number; count: number }>;
}

export async function getMyPointsSummary(): Promise<PointsSummary> {
  const response = await apiClient.get("/points/summary/mine");
  const data = unwrapApiData<{
    total?: number;
    byMonth?: Array<{ monthKey: string; total: number; count: number }>;
  }>(response.data);
  return {
    total: data.total ?? 0,
    byMonth: data.byMonth ?? []
  };
}
