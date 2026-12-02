import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export type ProposalStatus = "Draft" | "Sent" | "Viewed" | "Accepted" | "Rejected";

export interface ProposalClientSnapshot {
  company: string;
  contact: string;
  email: string;
  phone: string;
  gst?: string;
  address?: string;
}

export interface ProposalServiceLine {
  serviceId?: string;
  serviceName: string;
  description?: string;
  unitPrice: number;
  quantity: number;
}

export interface ProposalPackageLine {
  packageId?: string;
  packageName: string;
  tagline?: string;
  description?: string;
  terms?: string[];
  packagePrice: number;
  billingFrequency?: string;
  estimatedDeliveryDays?: number | null;
  services: ProposalServiceLine[];
}

export interface ProposalAddonLine {
  addonId?: string;
  name: string;
  description?: string;
  unitPrice: number;
  quantity: number;
  pricingUnit?: string;
  billingFrequency?: string;
  included?: boolean;
}

export interface ProposalRow {
  id: string;
  leadId?: string | null;
  leadCompanyName?: string;
  version: number;
  status: ProposalStatus;
  clientSnapshot: ProposalClientSnapshot;
  notes: string;
  includeGst: boolean;
  packageLines: ProposalPackageLine[];
  addonLines: ProposalAddonLine[];
  subtotal: number;
  tax: number;
  total: number;
  sentAt?: string | null;
  acceptedAt?: string | null;
  rejectedAt?: string | null;
  publicViewExpiresAt?: string | null;
  clientMeetingAt?: string | null;
  clientAcceptedByName?: string | null;
  clientAcceptedByEmail?: string | null;
  clientAcceptanceNote?: string | null;
}

export interface ProposalDelivery {
  id: string;
  channel: string;
  status: string;
  recipientEmail?: string;
  recipientPhoneE164?: string;
  recipientName?: string;
  sentAt?: string | null;
  viewedAt?: string | null;
  failureReason?: string | null;
  viewUrl?: string | null;
}

export interface ProposalDetail extends ProposalRow {
  deliveries: ProposalDelivery[];
  publicViewUrl?: string | null;
}

export interface ProposalDeliveryConfig {
  emailFrom?: string;
  whatsappDisplayNumber?: string;
  whatsappConfigured?: boolean;
  whatsappSendEnabled?: boolean;
  proposalPublicBaseUrl?: string;
}

export interface ProposalDefaults {
  linkValidityDays: number;
}

export interface ProposalListParams {
  standalone?: boolean;
  leadId?: string;
  status?: ProposalStatus;
}

export interface ProposalClientSnapshotInput {
  company?: string;
  contact?: string;
  email?: string;
  phone?: string;
  gst?: string;
  address?: string;
}

export interface ProposalPackageLineInput {
  packageId?: string;
  packageName: string;
  tagline?: string;
  description?: string;
  terms?: string[];
  packagePrice: number;
  estimatedDeliveryDays?: number;
  services: Array<{
    serviceId?: string;
    serviceName: string;
    description?: string;
    unitPrice: number;
    quantity: number;
  }>;
}

export interface ProposalAddonLineInput {
  addonId?: string;
  name: string;
  description?: string;
  unitPrice: number;
  quantity: number;
  pricingUnit?: string;
  included?: boolean;
}

export interface SaveProposalInput {
  notes?: string;
  includeGst?: boolean;
  clientSnapshot?: ProposalClientSnapshotInput;
  packageLines?: ProposalPackageLineInput[];
  addonLines?: ProposalAddonLineInput[];
  validUntil?: string;
  leadId?: string | null;
}

export interface SendProposalInput {
  channel: "email" | "whatsapp";
  recipientEmail?: string;
  recipientPhoneE164?: string;
  recipientName?: string;
}

function mapClientSnapshot(raw: unknown): ProposalClientSnapshot {
  const row = (raw ?? {}) as Record<string, unknown>;
  return {
    company: row.company != null ? String(row.company) : "",
    contact: row.contact != null ? String(row.contact) : "",
    email: row.email != null ? String(row.email) : "",
    phone: row.phone != null ? String(row.phone) : "",
    gst: row.gst != null ? String(row.gst) : undefined,
    address: row.address != null ? String(row.address) : undefined
  };
}

function mapServiceLine(raw: unknown): ProposalServiceLine {
  const row = raw as Record<string, unknown>;
  return {
    serviceId:
      row.serviceId != null
        ? String((row.serviceId as Record<string, unknown>)?._id ?? row.serviceId)
        : undefined,
    serviceName: String(row.serviceName ?? ""),
    description: row.description != null ? String(row.description) : undefined,
    unitPrice: Number(row.unitPrice ?? 0),
    quantity: Number(row.quantity ?? 1)
  };
}

function mapPackageLine(raw: unknown): ProposalPackageLine {
  const row = raw as Record<string, unknown>;
  const services = Array.isArray(row.services) ? row.services.map(mapServiceLine) : [];
  const terms = Array.isArray(row.terms)
    ? row.terms.map(t => String(t ?? "").trim()).filter(Boolean)
    : undefined;
  return {
    packageId:
      row.packageId != null
        ? String((row.packageId as Record<string, unknown>)?._id ?? row.packageId)
        : undefined,
    packageName: String(row.packageName ?? ""),
    tagline: row.tagline != null ? String(row.tagline) : undefined,
    description: row.description != null ? String(row.description) : undefined,
    terms,
    packagePrice: Number(row.packagePrice ?? 0),
    billingFrequency:
      row.billingFrequency != null ? String(row.billingFrequency) : undefined,
    estimatedDeliveryDays:
      row.estimatedDeliveryDays != null ? Number(row.estimatedDeliveryDays) : null,
    services
  };
}

function mapAddonLine(raw: unknown): ProposalAddonLine {
  const row = raw as Record<string, unknown>;
  return {
    addonId:
      row.addonId != null
        ? String((row.addonId as Record<string, unknown>)?._id ?? row.addonId)
        : undefined,
    name: String(row.name ?? ""),
    description: row.description != null ? String(row.description) : undefined,
    unitPrice: Number(row.unitPrice ?? 0),
    quantity: Number(row.quantity ?? 1),
    pricingUnit: row.pricingUnit != null ? String(row.pricingUnit) : undefined,
    billingFrequency:
      row.billingFrequency != null ? String(row.billingFrequency) : undefined,
    included: row.included !== false
  };
}

function mapProposalRow(raw: unknown): ProposalRow {
  const row = raw as Record<string, unknown>;
  const leadRef = row.leadId as Record<string, unknown> | string | null | undefined;
  let leadId: string | null = null;
  let leadCompanyName: string | undefined;
  if (leadRef != null && typeof leadRef === "object") {
    leadId = String(leadRef._id ?? leadRef.id ?? "");
    leadCompanyName =
      leadRef.companyName != null ? String(leadRef.companyName) : undefined;
  } else if (leadRef != null) {
    leadId = String(leadRef);
  }

  return {
    id: String(row._id ?? row.id),
    leadId,
    leadCompanyName,
    version: Number(row.version ?? 1),
    status: (row.status as ProposalStatus) ?? "Draft",
    clientSnapshot: mapClientSnapshot(row.clientSnapshot),
    notes: row.notes != null ? String(row.notes) : "",
    includeGst: row.includeGst !== false,
    packageLines: Array.isArray(row.packageLines)
      ? row.packageLines.map(mapPackageLine)
      : [],
    addonLines: Array.isArray(row.addonLines) ? row.addonLines.map(mapAddonLine) : [],
    subtotal: Number(row.subtotal ?? 0),
    tax: Number(row.tax ?? 0),
    total: Number(row.total ?? 0),
    sentAt: row.sentAt != null ? String(row.sentAt) : null,
    acceptedAt: row.acceptedAt != null ? String(row.acceptedAt) : null,
    rejectedAt: row.rejectedAt != null ? String(row.rejectedAt) : null,
    publicViewExpiresAt:
      row.publicViewExpiresAt != null ? String(row.publicViewExpiresAt) : null,
    clientMeetingAt: row.clientMeetingAt != null ? String(row.clientMeetingAt) : null,
    clientAcceptedByName:
      row.clientAcceptedByName != null ? String(row.clientAcceptedByName) : null,
    clientAcceptedByEmail:
      row.clientAcceptedByEmail != null ? String(row.clientAcceptedByEmail) : null,
    clientAcceptanceNote:
      row.clientAcceptanceNote != null ? String(row.clientAcceptanceNote) : null
  };
}

function mapDelivery(raw: unknown): ProposalDelivery {
  const row = raw as Record<string, unknown>;
  const metadata = (row.metadata && typeof row.metadata === "object" ? row.metadata : {}) as Record<
    string,
    unknown
  >;
  return {
    id: String(row._id ?? row.id),
    channel: String(row.channel ?? ""),
    status: String(row.status ?? ""),
    recipientEmail: row.recipientEmail != null ? String(row.recipientEmail) : undefined,
    recipientPhoneE164:
      row.recipientPhoneE164 != null ? String(row.recipientPhoneE164) : undefined,
    recipientName: row.recipientName != null ? String(row.recipientName) : undefined,
    sentAt: row.sentAt != null ? String(row.sentAt) : null,
    viewedAt: row.viewedAt != null ? String(row.viewedAt) : null,
    failureReason: row.failureReason != null ? String(row.failureReason) : undefined,
    viewUrl: metadata.viewUrl != null ? String(metadata.viewUrl) : null
  };
}

export async function listProposals(params?: ProposalListParams): Promise<ProposalRow[]> {
  const response = await apiClient.get("/sales/proposals", {
    params: {
      standalone: params?.standalone ? "true" : undefined,
      leadId: params?.leadId || undefined,
      status: params?.status || undefined
    }
  });
  const data = unwrapApiData<{ proposals?: unknown[] }>(response.data);
  return (data.proposals ?? []).map(mapProposalRow);
}

export async function listProposalsByLead(leadId: string): Promise<ProposalRow[]> {
  const response = await apiClient.get(`/sales/leads/${leadId}/proposals`);
  const data = unwrapApiData<{ proposals?: unknown[] }>(response.data);
  return (data.proposals ?? []).map(mapProposalRow);
}

export async function getProposal(proposalId: string): Promise<ProposalDetail> {
  const response = await apiClient.get(`/sales/proposals/${proposalId}`);
  const data = unwrapApiData<{
    proposal?: unknown;
    deliveries?: unknown[];
    publicViewUrl?: string | null;
  }>(response.data);
  const proposal = mapProposalRow(data.proposal);
  const deliveries = (data.deliveries ?? []).map(mapDelivery);
  const publicViewUrl =
    data.publicViewUrl ||
    (data.proposal as { publicViewUrl?: string } | undefined)?.publicViewUrl ||
    deliveries.find(d => d.viewUrl)?.viewUrl ||
    null;
  return { ...proposal, deliveries, publicViewUrl };
}

export async function getProposalDeliveries(proposalId: string): Promise<ProposalDelivery[]> {
  const response = await apiClient.get(`/sales/proposals/${proposalId}/deliveries`);
  const data = unwrapApiData<{ deliveries?: unknown[] }>(response.data);
  return (data.deliveries ?? []).map(mapDelivery);
}

export async function getProposalDefaults(): Promise<ProposalDefaults> {
  const response = await apiClient.get("/sales/proposals/defaults");
  const data = unwrapApiData<{ defaults?: ProposalDefaults }>(response.data);
  return {
    linkValidityDays: Number(data.defaults?.linkValidityDays) || 30
  };
}

export async function createProposal(body: SaveProposalInput): Promise<ProposalRow> {
  const response = await apiClient.post("/sales/proposals", body);
  const data = unwrapApiData<{ proposal?: unknown }>(response.data);
  return mapProposalRow(data.proposal);
}

export async function createProposalForLead(
  leadId: string,
  body: SaveProposalInput
): Promise<ProposalRow> {
  const response = await apiClient.post(`/sales/leads/${leadId}/proposals`, body);
  const data = unwrapApiData<{ proposal?: unknown }>(response.data);
  return mapProposalRow(data.proposal);
}

export async function updateProposal(
  proposalId: string,
  body: SaveProposalInput
): Promise<ProposalRow> {
  const response = await apiClient.patch(`/sales/proposals/${proposalId}`, body);
  const data = unwrapApiData<{ proposal?: unknown }>(response.data);
  return mapProposalRow(data.proposal);
}

export async function reopenProposal(proposalId: string): Promise<ProposalRow> {
  const response = await apiClient.post(`/sales/proposals/${proposalId}/reopen`);
  const data = unwrapApiData<{ proposal?: unknown }>(response.data);
  return mapProposalRow(data.proposal);
}

export async function linkProposalLead(
  proposalId: string,
  leadId: string
): Promise<ProposalRow> {
  const response = await apiClient.patch(`/sales/proposals/${proposalId}/link-lead`, {
    leadId
  });
  const data = unwrapApiData<{ proposal?: unknown }>(response.data);
  return mapProposalRow(data.proposal);
}

export async function sendProposal(
  proposalId: string,
  body: SendProposalInput
): Promise<void> {
  await apiClient.post(`/sales/proposals/${proposalId}/send`, body);
}

export async function acceptProposal(proposalId: string): Promise<ProposalRow> {
  const response = await apiClient.post(`/sales/proposals/${proposalId}/accept`);
  const data = unwrapApiData<{ proposal?: unknown }>(response.data);
  return mapProposalRow(data.proposal);
}

export async function rejectProposal(proposalId: string): Promise<ProposalRow> {
  const response = await apiClient.post(`/sales/proposals/${proposalId}/reject`);
  const data = unwrapApiData<{ proposal?: unknown }>(response.data);
  return mapProposalRow(data.proposal);
}

export async function getProposalDeliveryConfig(): Promise<ProposalDeliveryConfig> {
  const response = await apiClient.get("/sales/proposals/delivery-config");
  const data = unwrapApiData<{ config?: ProposalDeliveryConfig }>(response.data);
  return data.config ?? {};
}

export function formatProposalInr(amount: number): string {
  return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}

export const REOPENABLE_PROPOSAL_STATUSES: ProposalStatus[] = ["Sent", "Viewed", "Rejected"];

export function canReopenProposal(status: ProposalStatus): boolean {
  return REOPENABLE_PROPOSAL_STATUSES.includes(status);
}
