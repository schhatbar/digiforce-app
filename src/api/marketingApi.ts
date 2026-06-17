import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface MarketingPortfolio {
  id: string;
  clientId?: string;
  clientName?: string;
  platform: string;
  lastSyncedAt?: string | null;
  status?: string;
}

export interface PortfolioSnapshot {
  id: string;
  capturedAt?: string;
  spend?: number;
  impressions?: number;
  clicks?: number;
  ctr?: number;
}

export interface MetaAdRow {
  id: string;
  name?: string;
  status?: string;
  spend?: number;
  impressions?: number;
}

export async function listPortfolios(params?: {
  page?: number;
  limit?: number;
  platform?: string;
}): Promise<MarketingPortfolio[]> {
  const response = await apiClient.get("/marketing/portfolios", { params });
  const data = unwrapApiData<{ links?: unknown[] }>(response.data);
  return (data.links ?? []).map(row => {
    const r = row as Record<string, unknown>;
    const client = r.client as Record<string, unknown> | undefined;
    return {
      id: String(r._id ?? r.id),
      clientId: client?._id != null ? String(client._id) : undefined,
      clientName: client?.companyName != null ? String(client.companyName) : undefined,
      platform: String(r.platform ?? "meta"),
      lastSyncedAt: r.lastSyncedAt != null ? String(r.lastSyncedAt) : null,
      status: r.status != null ? String(r.status) : undefined
    };
  });
}

export async function listPortfolioSnapshots(
  portfolioId: string,
  params?: { page?: number; limit?: number }
): Promise<PortfolioSnapshot[]> {
  const response = await apiClient.get(`/marketing/portfolios/${portfolioId}/snapshots`, {
    params
  });
  const data = unwrapApiData<{ snapshots?: unknown[] }>(response.data);
  return (data.snapshots ?? []).map(row => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r._id ?? r.id),
      capturedAt: r.capturedAt != null ? String(r.capturedAt) : undefined,
      spend: typeof r.spend === "number" ? r.spend : undefined,
      impressions: typeof r.impressions === "number" ? r.impressions : undefined,
      clicks: typeof r.clicks === "number" ? r.clicks : undefined,
      ctr: typeof r.ctr === "number" ? r.ctr : undefined
    };
  });
}

export async function listPortfolioMetaAds(
  portfolioId: string,
  params?: { page?: number; limit?: number; status?: string }
): Promise<MetaAdRow[]> {
  const response = await apiClient.get(`/marketing/portfolios/${portfolioId}/meta/ads`, {
    params
  });
  const data = unwrapApiData<{ ads?: unknown[] }>(response.data);
  return (data.ads ?? []).map(row => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r._id ?? r.id ?? r.adId),
      name: r.name != null ? String(r.name) : undefined,
      status: r.effectiveStatus != null ? String(r.effectiveStatus) : undefined,
      spend: typeof r.spend === "number" ? r.spend : undefined,
      impressions: typeof r.impressions === "number" ? r.impressions : undefined
    };
  });
}
