import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface SalesCity {
  id: string;
  name: string;
  state?: string;
  country?: string;
}

export interface ListSalesCitiesParams {
  q?: string;
  limit?: number;
  includeName?: string;
  includeState?: string;
}

function mapCity(raw: unknown): SalesCity {
  const row = raw as Record<string, unknown>;
  const name = String(row.name ?? "");
  const state = row.state != null ? String(row.state) : undefined;
  return {
    id: `${name}|${state ?? ""}`,
    name,
    state,
    country: row.country != null ? String(row.country) : "India"
  };
}

export async function listSalesCities(params: ListSalesCitiesParams = {}): Promise<SalesCity[]> {
  const response = await apiClient.get("/sales/cities/picker", { params });
  const data = unwrapApiData<{ cities?: unknown[] }>(response.data);
  return (data.cities ?? []).map(mapCity).filter(c => c.name.trim() !== "");
}
