import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface CatalogServicePackageLine {
  serviceId?: string;
  label: string;
  defaultUnitPrice: number;
  defaultQuantity: number;
}

export interface CatalogServicePackage {
  id: string;
  name: string;
  tagline?: string;
  description?: string;
  terms?: string[];
  packagePrice: number;
  suggestedMonthlyTotal: number;
  estimatedDeliveryDays?: number | null;
  isActive: boolean;
  lineItems: CatalogServicePackageLine[];
}

export interface CatalogService {
  id: string;
  name: string;
  tagline?: string;
  description?: string;
  terms?: string[];
  defaultMonthlyPrice: number;
  estimatedDeliveryDays?: number | null;
  isActive: boolean;
}

export interface CatalogServiceAddon {
  id: string;
  name: string;
  description?: string;
  defaultUnitPrice: number;
  pricingUnit?: string;
  isActive: boolean;
}

function normalizeTerms(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const terms = raw.map(t => String(t ?? "").trim()).filter(Boolean);
  return terms.length > 0 ? terms : undefined;
}

function mapPackageLine(raw: unknown): CatalogServicePackageLine {
  const row = raw as Record<string, unknown>;
  return {
    serviceId:
      row.serviceId != null
        ? String((row.serviceId as Record<string, unknown>)?._id ?? row.serviceId)
        : undefined,
    label: String(row.label ?? ""),
    defaultUnitPrice: Number(row.defaultUnitPrice ?? 0),
    defaultQuantity: Number(row.defaultQuantity ?? 1)
  };
}

function mapPackage(raw: unknown): CatalogServicePackage {
  const row = raw as Record<string, unknown>;
  return {
    id: String(row._id ?? row.id),
    name: String(row.name ?? "Package"),
    tagline: row.tagline != null ? String(row.tagline) : undefined,
    description: row.description != null ? String(row.description) : undefined,
    terms: normalizeTerms(row.terms),
    packagePrice: Number(row.packagePrice ?? 0),
    suggestedMonthlyTotal: Number(row.suggestedMonthlyTotal ?? 0),
    estimatedDeliveryDays:
      row.estimatedDeliveryDays != null ? Number(row.estimatedDeliveryDays) : null,
    isActive: row.isActive !== false,
    lineItems: Array.isArray(row.lineItems) ? row.lineItems.map(mapPackageLine) : []
  };
}

function mapService(raw: unknown): CatalogService {
  const row = raw as Record<string, unknown>;
  return {
    id: String(row._id ?? row.id),
    name: String(row.name ?? "Service"),
    tagline: row.tagline != null ? String(row.tagline) : undefined,
    description: row.description != null ? String(row.description) : undefined,
    terms: normalizeTerms(row.terms),
    defaultMonthlyPrice: Number(row.defaultMonthlyPrice ?? 0),
    estimatedDeliveryDays:
      row.estimatedDeliveryDays != null ? Number(row.estimatedDeliveryDays) : null,
    isActive: row.isActive !== false
  };
}

function mapAddon(raw: unknown): CatalogServiceAddon {
  const row = raw as Record<string, unknown>;
  return {
    id: String(row._id ?? row.id),
    name: String(row.name ?? "Add-on"),
    description: row.description != null ? String(row.description) : undefined,
    defaultUnitPrice: Number(row.defaultUnitPrice ?? 0),
    pricingUnit: row.pricingUnit != null ? String(row.pricingUnit) : undefined,
    isActive: row.isActive !== false
  };
}

export async function listServicePackages(): Promise<CatalogServicePackage[]> {
  const response = await apiClient.get("/service-packages");
  const data = unwrapApiData<{ packages?: unknown[] }>(response.data);
  return (data.packages ?? []).map(mapPackage);
}

export async function listServices(): Promise<CatalogService[]> {
  const response = await apiClient.get("/services");
  const data = unwrapApiData<{ services?: unknown[] }>(response.data);
  return (data.services ?? []).map(mapService);
}

export async function listServiceAddons(): Promise<CatalogServiceAddon[]> {
  const response = await apiClient.get("/service-addons");
  const data = unwrapApiData<{ addons?: unknown[] }>(response.data);
  return (data.addons ?? []).map(mapAddon);
}

export function catalogMaps(services: CatalogService[], packages: CatalogServicePackage[]): {
  serviceById: Map<string, Record<string, unknown>>;
  packageById: Map<string, Record<string, unknown>>;
} {
  const serviceById = new Map<string, Record<string, unknown>>();
  services.forEach(s => serviceById.set(s.id, s as unknown as Record<string, unknown>));
  const packageById = new Map<string, Record<string, unknown>>();
  packages.forEach(p => packageById.set(p.id, p as unknown as Record<string, unknown>));
  return { serviceById, packageById };
}
