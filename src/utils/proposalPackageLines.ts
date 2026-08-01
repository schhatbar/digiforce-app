import type { ProposalPackageLine } from "@api/proposalsApi";
import type { EditableProposalAddonLine } from "@utils/proposalAddonLines";
import { sumIncludedAddons } from "@utils/proposalAddonLines";
import {
  DEFAULT_CLIENT_SERVICE_BILLING_FREQUENCY,
  getBillingFrequencyMonthMultiplier,
  normalizeClientBillingFrequency,
  type ClientServiceBillingFrequency
} from "@constants/clientServiceBilling";

export interface EditableProposalServiceLine {
  serviceId: string;
  serviceName: string;
  description: string;
  included: boolean;
  unitPrice: number;
  quantity: number;
}

export interface EditableProposalPackageLine {
  _key: string;
  packageId: string;
  packageName: string;
  tagline: string;
  description: string;
  terms: string[];
  packagePrice: number;
  priceMode: "bundle" | "lines";
  billingFrequency: ClientServiceBillingFrequency;
  estimatedDeliveryDays: number | null;
  expanded: boolean;
  services: EditableProposalServiceLine[];
}

function normalizeTermsList(terms: unknown): string[] {
  return (Array.isArray(terms) ? terms : [])
    .map(t => String(t ?? "").trim())
    .filter(Boolean);
}

function defaultPriceMode(packagePrice: number): "bundle" | "lines" {
  return Number(packagePrice) > 0 ? "bundle" : "lines";
}

function resolveServiceDescription(
  serviceId: string,
  serviceById: Map<string, Record<string, unknown>> | undefined,
  fallback = ""
): string {
  if (fallback && String(fallback).trim()) return String(fallback).trim();
  if (!serviceId || !serviceById) return "";
  const svc = serviceById.get(String(serviceId));
  return svc?.description != null ? String(svc.description).trim() : "";
}

export function newProposalLineKey(): string {
  return `pl-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function sumIncludedServices(services: EditableProposalServiceLine[]): number {
  return (services ?? [])
    .filter(s => s && s.included !== false)
    .reduce((sum, s) => sum + (Number(s.unitPrice) || 0) * (Number(s.quantity) || 1), 0);
}

export function computeEditableLineTotal(line: EditableProposalPackageLine | null): number {
  if (!line) return 0;
  const monthly =
    line.priceMode === "bundle"
      ? Number(line.packagePrice) || 0
      : sumIncludedServices(line.services);
  const mult = getBillingFrequencyMonthMultiplier(
    normalizeClientBillingFrequency(line.billingFrequency)
  );
  return roundProposalMoney(monthly * mult);
}

export function computeEditableProposalTotal(lines: EditableProposalPackageLine[]): number {
  return (lines ?? []).reduce((sum, line) => sum + computeEditableLineTotal(line), 0);
}

export const PROPOSAL_GST_RATE = 18;

export function roundProposalMoney(value: number): number {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function computeProposalTotalsFromSubtotal(
  subtotal: number,
  includeGst: boolean,
  gstRate = PROPOSAL_GST_RATE
): { subtotal: number; tax: number; total: number } {
  const sub = roundProposalMoney(subtotal);
  const rate = Number(gstRate) || PROPOSAL_GST_RATE;
  const tax = includeGst ? roundProposalMoney((sub * rate) / 100) : 0;
  return { subtotal: sub, tax, total: roundProposalMoney(sub + tax) };
}

export function computeEditableProposalTotals(
  lines: EditableProposalPackageLine[],
  includeGst: boolean,
  addonLines: EditableProposalAddonLine[] = []
): { subtotal: number; tax: number; total: number } {
  const packageSubtotal = computeEditableProposalTotal(lines);
  const addonSubtotal = sumIncludedAddons(addonLines);
  return computeProposalTotalsFromSubtotal(packageSubtotal + addonSubtotal, includeGst);
}

export function editableLineToClientViewLine(line: EditableProposalPackageLine): {
  packageId?: string;
  packageName: string;
  tagline: string;
  description: string;
  packagePrice: number;
  billingFrequency: ClientServiceBillingFrequency;
  estimatedDeliveryDays?: number;
  terms: string[];
  services: Array<{
    serviceId?: string;
    serviceName: string;
    description: string;
    unitPrice: number;
    quantity: number;
  }>;
} {
  const included = (line.services || []).filter(s => s && s.included !== false && s.serviceName);
  const packagePrice = line.priceMode === "bundle" ? Number(line.packagePrice) || 0 : 0;

  return {
    ...(line.packageId ? { packageId: line.packageId } : {}),
    packageName: String(line.packageName || "Custom package").trim(),
    tagline: line.tagline != null ? String(line.tagline).trim() : "",
    description: line.description != null ? String(line.description).trim() : "",
    packagePrice,
    billingFrequency: normalizeClientBillingFrequency(
      line.billingFrequency || DEFAULT_CLIENT_SERVICE_BILLING_FREQUENCY
    ),
    ...(line.estimatedDeliveryDays != null
      ? { estimatedDeliveryDays: Number(line.estimatedDeliveryDays) }
      : {}),
    terms: normalizeTermsList(line.terms),
    services: included.map(s => ({
      ...(s.serviceId ? { serviceId: s.serviceId } : {}),
      serviceName: String(s.serviceName).trim(),
      description: s.description != null ? String(s.description).trim() : "",
      unitPrice: Number(s.unitPrice) || 0,
      quantity: Number(s.quantity) || 1
    }))
  };
}

export function catalogPackageToEditableLine(
  pkg: {
    id?: string;
    _id?: string;
    name?: string;
    tagline?: string;
    description?: string;
    terms?: string[];
    packagePrice?: number;
    suggestedMonthlyTotal?: number;
    estimatedDeliveryDays?: number | null;
    lineItems?: Array<{
      serviceId?: string;
      label?: string;
      defaultUnitPrice?: number;
      defaultQuantity?: number;
    }>;
  },
  serviceById?: Map<string, Record<string, unknown>>
): EditableProposalPackageLine {
  const packagePrice = Number(pkg?.packagePrice ?? pkg?.suggestedMonthlyTotal ?? 0);
  return {
    _key: newProposalLineKey(),
    packageId: pkg?.id != null ? String(pkg.id) : pkg?._id != null ? String(pkg._id) : "",
    packageName: pkg?.name ?? "Package",
    tagline: pkg?.tagline != null ? String(pkg.tagline).trim() : "",
    description: pkg?.description != null ? String(pkg.description).trim() : "",
    terms: normalizeTermsList(pkg?.terms),
    packagePrice,
    priceMode: defaultPriceMode(packagePrice),
    billingFrequency: DEFAULT_CLIENT_SERVICE_BILLING_FREQUENCY,
    estimatedDeliveryDays: pkg?.estimatedDeliveryDays ?? null,
    expanded: true,
    services: (pkg?.lineItems ?? []).map(li => {
      const serviceId = li?.serviceId != null ? String(li.serviceId) : "";
      return {
        serviceId,
        serviceName: li?.label ?? "",
        description: resolveServiceDescription(serviceId, serviceById),
        included: true,
        unitPrice: Number(li?.defaultUnitPrice ?? 0),
        quantity: Number(li?.defaultQuantity ?? 1)
      };
    })
  };
}

export function catalogServiceToEditableLine(svc: {
  id?: string;
  _id?: string;
  name?: string;
  tagline?: string;
  description?: string;
  terms?: string[];
  defaultMonthlyPrice?: number;
  estimatedDeliveryDays?: number | null;
}): EditableProposalPackageLine {
  const unitPrice = Number(svc?.defaultMonthlyPrice ?? 0);
  return {
    _key: newProposalLineKey(),
    packageId: "",
    packageName: svc?.name ?? "Service",
    tagline: svc?.tagline != null ? String(svc.tagline).trim() : "",
    description: svc?.description != null ? String(svc.description).trim() : "",
    terms: normalizeTermsList(svc?.terms),
    packagePrice: 0,
    priceMode: "lines",
    billingFrequency: DEFAULT_CLIENT_SERVICE_BILLING_FREQUENCY,
    estimatedDeliveryDays: svc?.estimatedDeliveryDays ?? null,
    expanded: true,
    services: [
      {
        serviceId: svc?.id != null ? String(svc.id) : svc?._id != null ? String(svc._id) : "",
        serviceName: svc?.name ?? "",
        description: "",
        included: true,
        unitPrice,
        quantity: 1
      }
    ]
  };
}

export function savedProposalLinesToEditable(
  savedLines: Array<{
    packageId?: string;
    packageName?: string;
    tagline?: string;
    description?: string;
    terms?: string[];
    packagePrice?: number;
    billingFrequency?: string;
    estimatedDeliveryDays?: number | null;
    services?: Array<{
      serviceId?: string;
      serviceName?: string;
      description?: string;
      unitPrice?: number;
      quantity?: number;
    }>;
  }>,
  serviceById?: Map<string, Record<string, unknown>>
): EditableProposalPackageLine[] {
  return (savedLines ?? []).map(line => {
    const packagePrice = Number(line?.packagePrice ?? 0);
    const services = (line?.services ?? []).map(s => ({
      serviceId: s?.serviceId != null ? String(s.serviceId) : "",
      serviceName: s?.serviceName ?? "",
      description: resolveServiceDescription(
        s?.serviceId != null ? String(s.serviceId) : "",
        serviceById,
        s?.description
      ),
      included: true,
      unitPrice: Number(s?.unitPrice ?? 0),
      quantity: Number(s?.quantity ?? 1)
    }));
    const lineSum = sumIncludedServices(services);
    const priceMode =
      packagePrice > 0 && Math.abs(packagePrice - lineSum) > 0.01 ? "bundle" : "lines";
    return {
      _key: newProposalLineKey(),
      packageId: line?.packageId != null ? String(line.packageId) : "",
      packageName: line?.packageName ?? "Package",
      tagline: line?.tagline != null ? String(line.tagline).trim() : "",
      description: line?.description != null ? String(line.description).trim() : "",
      terms: normalizeTermsList(line?.terms),
      packagePrice: priceMode === "bundle" ? packagePrice : lineSum,
      priceMode,
      billingFrequency: normalizeClientBillingFrequency(
        line?.billingFrequency || DEFAULT_CLIENT_SERVICE_BILLING_FREQUENCY
      ),
      estimatedDeliveryDays: line?.estimatedDeliveryDays ?? null,
      expanded: false,
      services
    };
  });
}

export function editableLinesToApiPayload(
  lines: EditableProposalPackageLine[]
): ReturnType<typeof editableLineToClientViewLine>[] {
  return (lines ?? [])
    .map(line => {
      const included = (line?.services ?? []).filter(s => s && s.included !== false && s.serviceName);
      if (included.length === 0 && !String(line?.packageName ?? "").trim()) return null;
      return editableLineToClientViewLine(line);
    })
    .filter((line): line is NonNullable<typeof line> => line != null);
}

export function getSavedPackageLineDisplayMode(line: {
  packagePrice?: number;
  services?: Array<{ unitPrice?: number; quantity?: number }>;
}): "bundle" | "lines" {
  const packagePrice = Number(line?.packagePrice ?? 0);
  const lineSum = sumIncludedServices(
    (line?.services ?? []).map(s => ({
      serviceId: "",
      serviceName: "x",
      description: "",
      included: true,
      unitPrice: Number(s?.unitPrice ?? 0),
      quantity: Number(s?.quantity ?? 1)
    }))
  );
  if (packagePrice > 0 && Math.abs(packagePrice - lineSum) > 0.01) return "bundle";
  return "lines";
}

export function getSavedPackageLineTotal(line: {
  packagePrice?: number;
  billingFrequency?: string;
  services?: Array<{ unitPrice?: number; quantity?: number }>;
}): number {
  const mode = getSavedPackageLineDisplayMode(line);
  const monthly =
    mode === "bundle"
      ? Number(line?.packagePrice) || 0
      : sumIncludedServices(
          (line?.services ?? []).map(s => ({
            serviceId: "",
            serviceName: "x",
            description: "",
            included: true,
            unitPrice: Number(s?.unitPrice ?? 0),
            quantity: Number(s?.quantity ?? 1)
          }))
        );
  const mult = getBillingFrequencyMonthMultiplier(
    normalizeClientBillingFrequency(line?.billingFrequency)
  );
  return roundProposalMoney(monthly * mult);
}

export function formatInr(amount: number): string {
  return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}

export function termsToMultiline(terms: string[]): string {
  return (terms ?? []).join("\n");
}

export function multilineToTerms(text: string): string[] {
  return String(text ?? "")
    .split("\n")
    .map(line => line.trim())
    .filter(Boolean);
}

export function enrichProposalLinesWithServiceDescriptions(
  lines: EditableProposalPackageLine[],
  serviceById: Map<string, Record<string, unknown>>
): EditableProposalPackageLine[] {
  if (!serviceById.size || !lines?.length) return lines;

  let changed = false;
  const next = lines.map(line => {
    let lineChanged = false;
    const services = (line.services ?? []).map(s => {
      if (s?.description && String(s.description).trim()) return s;
      const description = resolveServiceDescription(s?.serviceId, serviceById);
      if (!description) return s;
      lineChanged = true;
      return { ...s, description };
    });
    if (lineChanged) {
      changed = true;
      return { ...line, services };
    }
    return line;
  });

  return changed ? next : lines;
}

export function enrichProposalLinesWithPackageCatalog(
  lines: EditableProposalPackageLine[],
  packageById: Map<string, Record<string, unknown>>
): EditableProposalPackageLine[] {
  if (!packageById.size || !lines?.length) return lines;

  let changed = false;
  const next = lines.map(line => {
    if (!line?.packageId) return line;
    const pkg = packageById.get(String(line.packageId));
    if (!pkg) return line;

    const patch: Partial<EditableProposalPackageLine> = {};
    if (!line.tagline && pkg.tagline) patch.tagline = String(pkg.tagline).trim();
    if (!line.description && pkg.description) patch.description = String(pkg.description).trim();
    if ((!line.terms || line.terms.length === 0) && Array.isArray(pkg.terms)) {
      patch.terms = normalizeTermsList(pkg.terms);
    }
    if (line.estimatedDeliveryDays == null && pkg.estimatedDeliveryDays != null) {
      patch.estimatedDeliveryDays = Number(pkg.estimatedDeliveryDays);
    }

    if (Object.keys(patch).length === 0) return line;
    changed = true;
    return { ...line, ...patch };
  });

  return changed ? next : lines;
}

export function hasEditableProposalPackageContent(
  lines: EditableProposalPackageLine[] | undefined | null
): boolean {
  return editableLinesToApiPayload(lines ?? []).some(
    line => Array.isArray(line?.services) && line.services.length > 0
  );
}

export function hasSavedProposalPackageContent(
  packageLines: ProposalPackageLine[] | undefined | null
): boolean {
  return (packageLines ?? []).some(
    line => Array.isArray(line?.services) && line.services.length > 0
  );
}
