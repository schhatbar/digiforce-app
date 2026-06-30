import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface PointsSummary {
  total: number;
  byMonth: Array<{ monthKey: string; total: number; count: number }>;
}

export interface PointsLedgerEntry {
  id: string;
  eventType?: string;
  pointsDelta?: number;
  monthKey?: string;
  createdAt?: string;
}

export interface PointsLedgerResult {
  items: PointsLedgerEntry[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

function mapLedgerEntry(row: unknown): PointsLedgerEntry {
  const r = row as Record<string, unknown>;
  return {
    id: String(r._id ?? r.id),
    eventType: r.eventType != null ? String(r.eventType) : undefined,
    pointsDelta: typeof r.pointsDelta === "number" ? r.pointsDelta : undefined,
    monthKey: r.monthKey != null ? String(r.monthKey) : undefined,
    createdAt: r.createdAt != null ? String(r.createdAt) : undefined
  };
}

export async function summaryMine(): Promise<PointsSummary> {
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

/** @deprecated Use summaryMine */
export async function getMyPointsSummary(): Promise<PointsSummary> {
  return summaryMine();
}

export async function listMineLedger(params?: {
  page?: number;
  limit?: number;
}): Promise<PointsLedgerResult> {
  const response = await apiClient.get("/points/ledger/mine", { params });
  const data = unwrapApiData<{
    items?: unknown[];
    pagination?: Partial<PointsLedgerResult["pagination"]>;
  }>(response.data);

  const paginationRaw = data.pagination ?? {};
  const limit = paginationRaw.limit ?? params?.limit ?? 50;

  return {
    items: (data.items ?? []).map(mapLedgerEntry),
    pagination: {
      total: paginationRaw.total ?? 0,
      page: paginationRaw.page ?? params?.page ?? 1,
      limit,
      totalPages: paginationRaw.totalPages ?? 1
    }
  };
}
