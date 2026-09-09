import { apiClient } from "./client";
import type { FollowUpType, LeadType, MeetingMode, SalesFollowUp, SalesLead, SpancoStage } from "@types/domain";
import { unwrapApiData } from "@utils/apiResponse";
import { mapApiFollowUp, mapApiLead } from "@utils/mapSales";

function mapKanbanLeadSafe(row: unknown): SalesLead | null {
  try {
    return mapApiLead(row as Parameters<typeof mapApiLead>[0]);
  } catch {
    return null;
  }
}

export interface KanbanData {
  stages: SpancoStage[];
  byStage: Record<SpancoStage, SalesLead[]>;
  allLeads: SalesLead[];
}

export interface LeadsListParams {
  query?: string;
  ownerUserId?: string;
  assignedUserId?: string;
  leadType?: LeadType;
  stage?: SpancoStage;
  city?: string;
  listTab?: "leads" | "today" | "overdue";
  page?: number;
  limit?: number;
}

export interface PaginatedLeadsResponse {
  leads: SalesLead[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore: boolean;
  };
  stageCounts: Record<SpancoStage, number>;
  tabCounts: {
    leads: number;
    today: number;
    overdue: number;
  };
  openCount: number;
}

export interface SalesPickerUser {
  id: string;
  name: string;
  email?: string;
}

export interface SalesPickerClient {
  id: string;
  companyName: string;
}

function mapKanbanPayload(data: {
  stages?: string[];
  byStage?: Record<string, unknown[]>;
}): KanbanData {
  const stages = (data.stages ?? []) as SpancoStage[];
  const byStage = {} as Record<SpancoStage, SalesLead[]>;
  const allLeads: SalesLead[] = [];

  stages.forEach(stage => {
    const rows = data.byStage?.[stage] ?? [];
    const mapped = rows
      .map(row => mapKanbanLeadSafe(row))
      .filter((lead): lead is SalesLead => lead != null);
    byStage[stage] = mapped;
    allLeads.push(...mapped);
  });

  return { stages, byStage, allLeads };
}

export async function getLeadsKanban(params?: LeadsListParams): Promise<KanbanData> {
  const response = await apiClient.get("/sales/leads/kanban", {
    params: {
      q: params?.query?.trim() || undefined,
      ownerUserId: params?.ownerUserId || undefined,
      assignedUserId: params?.assignedUserId || undefined,
      leadType: params?.leadType || undefined
    }
  });
  const data = unwrapApiData<{ stages?: string[]; byStage?: Record<string, unknown[]> }>(
    response.data
  );
  return mapKanbanPayload(data);
}

export async function listSalesLeads(
  params?: LeadsListParams
): Promise<PaginatedLeadsResponse> {
  const page = params?.page ?? 1;
  const limit = params?.limit ?? 20;
  const response = await apiClient.get("/sales/leads", {
    params: {
      page,
      limit,
      q: params?.query?.trim() || undefined,
      ownerUserId: params?.ownerUserId || undefined,
      assignedUserId: params?.assignedUserId || undefined,
      leadType: params?.leadType || undefined,
      stage: params?.stage || undefined,
      city: params?.city?.trim() || undefined,
      listTab: params?.listTab || "leads"
    }
  });
  const data = unwrapApiData<{
    leads?: unknown[];
    pagination?: Partial<PaginatedLeadsResponse["pagination"]>;
    stageCounts?: Record<string, number>;
    tabCounts?: Partial<PaginatedLeadsResponse["tabCounts"]>;
    openCount?: number;
  }>(response.data);

  const leads = (data.leads ?? [])
    .map(row => mapKanbanLeadSafe(row))
    .filter((lead): lead is SalesLead => lead != null);

  const stageKeys: SpancoStage[] = [
    "SUSPECT",
    "PROSPECT",
    "APPROACH",
    "NEGOTIATION",
    "CLOSURE",
    "ORDER_WON",
    "ORDER_LOST"
  ];
  const stageCounts = {} as Record<SpancoStage, number>;
  stageKeys.forEach(stage => {
    stageCounts[stage] = Number(data.stageCounts?.[stage] ?? 0);
  });

  const total = data.pagination?.total ?? leads.length;
  const totalPages =
    data.pagination?.totalPages ?? Math.max(Math.ceil(total / limit), 1);
  const resolvedPage = data.pagination?.page ?? page;

  return {
    leads,
    pagination: {
      page: resolvedPage,
      limit: data.pagination?.limit ?? limit,
      total,
      totalPages,
      hasMore: data.pagination?.hasMore ?? resolvedPage < totalPages
    },
    stageCounts,
    tabCounts: {
      leads: data.tabCounts?.leads ?? total,
      today: data.tabCounts?.today ?? 0,
      overdue: data.tabCounts?.overdue ?? 0
    },
    openCount: data.openCount ?? total
  };
}

export async function getSalesLeadById(leadId: string): Promise<SalesLead> {
  const response = await apiClient.get(`/sales/leads/${leadId}`);
  const data = unwrapApiData<{ lead?: unknown }>(response.data);
  const mapped = mapKanbanLeadSafe(data.lead ?? response.data);
  if (mapped == null) {
    throw new Error("Lead not found");
  }
  return mapped;
}

export async function getBookingStatus(): Promise<LeadBookingStatus> {
  const response = await apiClient.get("/sales/leads/booking-status");
  const data = unwrapApiData<Record<string, unknown>>(response.data);
  return {
    blocked: Boolean(data.blocked),
    overdueLeadCount: typeof data.overdueLeadCount === "number" ? data.overdueLeadCount : 0,
    overdueFollowUpCount:
      typeof data.overdueFollowUpCount === "number" ? data.overdueFollowUpCount : 0,
    overdueLeads: Array.isArray(data.overdueLeads)
      ? data.overdueLeads.map(row => {
          const r = row as Record<string, unknown>;
          return {
            id: String(r.id ?? ""),
            companyName: String(r.companyName ?? "Lead"),
            followUpAt: r.followUpAt != null ? String(r.followUpAt) : null
          };
        })
      : [],
    overdueFollowUps: Array.isArray(data.overdueFollowUps)
      ? data.overdueFollowUps.map(row => {
          const r = row as Record<string, unknown>;
          return {
            id: String(r.id ?? ""),
            leadId: r.leadId != null ? String(r.leadId) : null,
            dueAt: r.dueAt != null ? String(r.dueAt) : null,
            companyName: r.companyName != null ? String(r.companyName) : null,
            leadFollowUpAt: r.leadFollowUpAt != null ? String(r.leadFollowUpAt) : null
          };
        })
      : []
  };
}

export interface SalesUserPickerParams {
  /** When true (default), only users with sales-related roles. */
  salesOnly?: boolean;
  q?: string;
  /** Keep selected users visible even if they fall outside the sales filter. */
  includeIds?: string[];
}

export async function getSalesUserPicker(
  params?: SalesUserPickerParams
): Promise<SalesPickerUser[]> {
  const salesOnly = params?.salesOnly !== false;
  const includeIds = (params?.includeIds ?? []).filter(id => id.trim() !== "");
  const response = await apiClient.get("/sales/users/picker", {
    params: {
      salesOnly: salesOnly ? "true" : undefined,
      q: params?.q?.trim() || undefined,
      includeIds: includeIds.length > 0 ? includeIds.join(",") : undefined
    }
  });
  const data = unwrapApiData<{ users?: unknown[] }>(response.data);
  return (data.users ?? []).map(row => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r._id ?? r.id),
      name: String(r.name ?? r.email ?? "User"),
      email: r.email != null ? String(r.email) : undefined
    };
  });
}

export async function getSalesClientPicker(): Promise<SalesPickerClient[]> {
  const response = await apiClient.get("/sales/clients/picker");
  const data = unwrapApiData<{ clients?: unknown[] }>(response.data);
  return (data.clients ?? []).map(row => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r._id ?? r.id),
      companyName: String(r.companyName ?? "Client")
    };
  });
}

export interface AlternativePhoneInput {
  number: string;
  label?: string;
}

export interface CreateLeadInput {
  companyName?: string;
  contactName?: string;
  email?: string;
  phone?: string;
  notes?: string;
  location?: string;
  state?: string;
  country?: string;
  productPitch?: string;
  callingFeedback?: string;
  companyWebsite?: string;
  briefSummary?: string;
  meetingOutcome?: string;
  meetingMode?: MeetingMode | null;
  leadType?: LeadType;
  stage?: SpancoStage;
  followUpAt?: string | null;
  meetingAt?: string | null;
  firstCallAt?: string | null;
  createdFromTimestamp?: string;
  assignedUserIds?: string[];
  executiveUserId?: string;
  executiveName?: string;
  alternativePhones?: AlternativePhoneInput[];
  /** Link an existing client ledger. New clients are created at Order-Won. */
  existingClientId?: string;
}

export type PatchLeadInput = Partial<CreateLeadInput>;

export interface LeadBookingOverdueLead {
  id: string;
  companyName: string;
  followUpAt?: string | null;
}

export interface LeadBookingOverdueFollowUp {
  id: string;
  leadId?: string | null;
  dueAt?: string | null;
  companyName?: string | null;
  leadFollowUpAt?: string | null;
}

export interface LeadBookingStatus {
  blocked: boolean;
  overdueLeadCount: number;
  overdueFollowUpCount: number;
  overdueLeads: LeadBookingOverdueLead[];
  overdueFollowUps: LeadBookingOverdueFollowUp[];
}

export async function createLead(body: CreateLeadInput): Promise<SalesLead> {
  const response = await apiClient.post("/sales/leads", body);
  const data = unwrapApiData<{ lead: unknown }>(response.data);
  return mapApiLead(data.lead as Parameters<typeof mapApiLead>[0]);
}

export async function patchLeadStage(leadId: string, stage: SpancoStage): Promise<SalesLead> {
  const response = await apiClient.patch(`/sales/leads/${leadId}/stage`, { stage });
  const data = unwrapApiData<{ lead: unknown }>(response.data);
  return mapApiLead(data.lead as Parameters<typeof mapApiLead>[0]);
}

export async function patchLead(leadId: string, body: PatchLeadInput): Promise<SalesLead> {
  const response = await apiClient.patch(`/sales/leads/${leadId}`, body);
  const data = unwrapApiData<{ lead: unknown }>(response.data);
  return mapApiLead(data.lead as Parameters<typeof mapApiLead>[0]);
}

export interface HistoryChange {
  field?: string;
  label?: string;
  from?: unknown;
  to?: unknown;
}

export interface HistoryProposalSnapshot {
  proposalId?: string | null;
  version?: number | null;
  status?: string | null;
  subtotal?: number;
  discount?: number;
  discountPercent?: number;
  tax?: number;
  total?: number;
  includeGst?: boolean;
  packageLines?: Array<{
    label?: string;
    quantity?: number;
    unitPrice?: number;
    lineTotal?: number;
  }>;
  addonLines?: Array<{
    label?: string;
    quantity?: number;
    unitPrice?: number;
    lineTotal?: number;
  }>;
  paymentMode?: string;
  installmentCount?: number;
  channel?: string | null;
  recipient?: string | null;
}

export interface HistoryFeedItem {
  id: string;
  kind: string;
  occurredAt?: string;
  actor?: { id?: string; name?: string; email?: string } | null;
  action?: string;
  summary?: string;
  changes?: HistoryChange[];
  source?: string;
  proposal?: HistoryProposalSnapshot | null;
  followUp?: {
    id?: string;
    notes?: string;
    completedAt?: string | null;
  } | null;
}

export async function getLeadHistory(
  leadId: string,
  params?: { limit?: number; skip?: number }
): Promise<{ items: HistoryFeedItem[]; total: number }> {
  const response = await apiClient.get(`/sales/leads/${leadId}/history`, { params });
  const data = unwrapApiData<{ items?: HistoryFeedItem[]; total?: number }>(response.data);
  return {
    items: Array.isArray(data.items) ? data.items : [],
    total: Number(data.total) || 0
  };
}

export interface ConvertLeadInput {
  companyName?: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
}

export async function convertLead(
  leadId: string,
  body?: ConvertLeadInput
): Promise<{ clientId: string; lead: SalesLead }> {
  const response = await apiClient.post(`/sales/leads/${leadId}/convert`, body ?? {});
  const data = unwrapApiData<{ client: Record<string, unknown>; lead: unknown }>(response.data);
  const clientId = String(data.client?._id ?? data.client?.id ?? "");
  return {
    clientId,
    lead: mapApiLead(data.lead as Parameters<typeof mapApiLead>[0])
  };
}

export async function listFollowUps(leadId: string): Promise<SalesFollowUp[]> {
  const response = await apiClient.get("/sales/follow-ups", { params: { leadId } });
  const data = unwrapApiData<{ followUps: unknown[] }>(response.data);
  return (data.followUps ?? []).map(row =>
    mapApiFollowUp(row as Parameters<typeof mapApiFollowUp>[0])
  );
}

export interface CreateFollowUpInput {
  leadId: string;
  type: FollowUpType;
  dueAt?: string;
  notes?: string;
}

export async function createFollowUp(body: CreateFollowUpInput): Promise<SalesFollowUp> {
  const response = await apiClient.post("/sales/follow-ups", body);
  const data = unwrapApiData<{ followUp: unknown }>(response.data);
  return mapApiFollowUp(data.followUp as Parameters<typeof mapApiFollowUp>[0]);
}

export async function completeFollowUp(
  followUpId: string,
  body?: { outcome?: string; notes?: string }
): Promise<SalesFollowUp> {
  const response = await apiClient.patch(`/sales/follow-ups/${followUpId}/complete`, body ?? {});
  const data = unwrapApiData<{ followUp: unknown }>(response.data);
  return mapApiFollowUp(data.followUp as Parameters<typeof mapApiFollowUp>[0]);
}

export interface SalesServiceOption {
  id: string;
  name: string;
}

export async function listSalesServicesPicker(): Promise<SalesServiceOption[]> {
  const response = await apiClient.get("/sales/services/picker");
  const data = unwrapApiData<{ services?: unknown[] }>(response.data);
  return (data.services ?? []).map(row => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r._id ?? r.id ?? r.name),
      name: String(r.name ?? "")
    };
  }).filter(s => s.name.trim() !== "");
}

export interface PendingLeadOffer {
  offerId: string;
  leadId: string;
  offeredAt?: string;
  expiresAt: string;
  remainingSeconds: number;
  lead: {
    id: string;
    companyName: string;
    contactName?: string;
    phone?: string;
    email?: string;
    source?: string;
    campaign?: string;
  };
}

export async function getMyPendingLeadOffer(): Promise<PendingLeadOffer | null> {
  const response = await apiClient.get("/sales/leads/my-pending-offer");
  const data = unwrapApiData<{ offer: PendingLeadOffer | null }>(response.data);
  return data.offer ?? null;
}

export async function acceptLeadOffer(offerId: string): Promise<void> {
  await apiClient.post(`/sales/leads/offers/${offerId}/accept`);
}

export async function declineLeadOffer(offerId: string): Promise<void> {
  await apiClient.post(`/sales/leads/offers/${offerId}/decline`);
}

export async function expireLeadOffer(offerId: string): Promise<void> {
  await apiClient.post(`/sales/leads/offers/${offerId}/expire`);
}
