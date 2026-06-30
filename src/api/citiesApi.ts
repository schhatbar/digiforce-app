import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface SalesCity {
  id: string;
  name: string;
  state?: string;
}

function mapCity(raw: unknown): SalesCity {
  const row = raw as Record<string, unknown>;
  return {
    id: String(row._id ?? row.id ?? row.name),
    name: String(row.name ?? ""),
    state: row.state != null ? String(row.state) : undefined
  };
}

export async function listSalesCities(): Promise<SalesCity[]> {
  const response = await apiClient.get("/sales/cities/picker");
  const data = unwrapApiData<{ cities?: unknown[] }>(response.data);
  return (data.cities ?? []).map(mapCity).filter(c => c.name.trim() !== "");
}
