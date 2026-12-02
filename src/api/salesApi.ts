import { apiClient } from "./client";
import type {
  FollowUpType,
  LeadType,
  MeetingMode,
  SalesFollowUp,
  SalesLead,
  SalesVisit,
  SalesVisitTrailPoint,
  SpancoStage
} from "@types/domain";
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
            clientId: r.clientId != null ? String(r.clientId) : null,
            dueAt: r.dueAt != null ? String(r.dueAt) : null,
            companyName: r.companyName != null ? String(r.companyName) : null,
            leadFollowUpAt: r.leadFollowUpAt != null ? String(r.leadFollowUpAt) : null,
            isBookedMeeting: Boolean(r.isBookedMeeting)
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
  clientId?: string | null;
  dueAt?: string | null;
  companyName?: string | null;
  leadFollowUpAt?: string | null;
  isBookedMeeting?: boolean;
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
    type?: string;
    notes?: string;
    dueAt?: string | null;
    tbroAt?: string | null;
    isBookedMeeting?: boolean;
    completedAt?: string | null;
    visitStatus?: string;
    startAddress?: string;
    endAddress?: string;
    endDistanceMeters?: number | null;
    attachments?: { id: string; fileName: string }[];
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

export async function getClientHistory(
  clientId: string,
  params?: { limit?: number; skip?: number; kind?: string }
): Promise<{ items: HistoryFeedItem[]; total: number }> {
  const response = await apiClient.get(`/clients/${clientId}/history`, { params });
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

export async function listFollowUps(params: {
  leadId?: string;
  clientId?: string;
}): Promise<SalesFollowUp[]> {
  const response = await apiClient.get("/sales/follow-ups", { params });
  const data = unwrapApiData<{ followUps: unknown[] }>(response.data);
  return (data.followUps ?? []).map(row =>
    mapApiFollowUp(row as Parameters<typeof mapApiFollowUp>[0])
  );
}

export interface CreateFollowUpInput {
  leadId?: string;
  clientId?: string;
  type: FollowUpType;
  dueAt?: string;
  tbroAt?: string;
  notes?: string;
  meetingPurpose?: string;
  callResult?: string;
  bookedMeeting?: boolean;
}

export async function createFollowUp(body: CreateFollowUpInput): Promise<SalesFollowUp> {
  const response = await apiClient.post("/sales/follow-ups", body);
  const data = unwrapApiData<{ followUp: unknown }>(response.data);
  return mapApiFollowUp(data.followUp as Parameters<typeof mapApiFollowUp>[0]);
}

export async function uploadFollowUpAttachment(
  followUpId: string,
  file: { uri: string; name: string; type: string },
  options?: { kind?: "document" | "client_selfie" }
): Promise<void> {
  const form = new FormData();
  form.append("file", {
    uri: file.uri,
    name: file.name,
    type: file.type
  } as unknown as Blob);
  if (options?.kind) {
    form.append("kind", options.kind);
  }
  await apiClient.post(`/sales/follow-ups/${followUpId}/attachments`, form, {
    timeout: 60000
  });
}

export async function downloadFollowUpAttachment(
  followUpId: string,
  attachmentId: string
): Promise<{ url: string; fileName?: string }> {
  const response = await apiClient.get(
    `/sales/follow-ups/${followUpId}/attachments/${attachmentId}/download`
  );
  const data = unwrapApiData<{ url?: string; fileName?: string }>(response.data);
  return { url: data.url || "", fileName: data.fileName };
}

export async function completeFollowUp(
  followUpId: string,
  body?: { outcome?: string; notes?: string }
): Promise<SalesFollowUp> {
  const response = await apiClient.patch(`/sales/follow-ups/${followUpId}/complete`, body ?? {});
  const data = unwrapApiData<{ followUp: unknown }>(response.data);
  return mapApiFollowUp(data.followUp as Parameters<typeof mapApiFollowUp>[0]);
}

export type MeetingGpsBody = {
  latitude: number;
  longitude: number;
  accuracy: number;
  capturedAt: string;
  notes?: string;
};

export type CompleteMeetingBody = Partial<MeetingGpsBody> & {
  manual?: boolean;
  notes?: string;
  endAddress?: string;
};

export async function startFollowUpMeeting(
  followUpId: string,
  gps: MeetingGpsBody
): Promise<SalesFollowUp> {
  const response = await apiClient.post(`/sales/follow-ups/${followUpId}/start-meeting`, gps);
  const data = unwrapApiData<{ followUp: unknown }>(response.data);
  return mapApiFollowUp(data.followUp as Parameters<typeof mapApiFollowUp>[0]);
}

export async function pingFollowUpMeetingLocation(
  followUpId: string,
  points: MeetingGpsBody[]
): Promise<SalesFollowUp | null> {
  const response = await apiClient.post(`/sales/follow-ups/${followUpId}/location-pings`, { points });
  const data = unwrapApiData<{ followUp?: unknown }>(response.data);
  return data.followUp
    ? mapApiFollowUp(data.followUp as Parameters<typeof mapApiFollowUp>[0])
    : null;
}

export async function completeFollowUpMeeting(
  followUpId: string,
  body: CompleteMeetingBody
): Promise<SalesFollowUp> {
  const response = await apiClient.post(`/sales/follow-ups/${followUpId}/complete-meeting`, body);
  const data = unwrapApiData<{ followUp: unknown }>(response.data);
  return mapApiFollowUp(data.followUp as Parameters<typeof mapApiFollowUp>[0]);
}

export async function allowFollowUpManualComplete(followUpId: string): Promise<SalesFollowUp> {
  const response = await apiClient.post(`/sales/follow-ups/${followUpId}/allow-manual-complete`);
  const data = unwrapApiData<{ followUp: unknown }>(response.data);
  return mapApiFollowUp(data.followUp as Parameters<typeof mapApiFollowUp>[0]);
}

function mapApiVisit(raw: Record<string, unknown>): SalesVisit {
  const trailRaw = Array.isArray(raw.trail) ? raw.trail : [];
  const trail: SalesVisitTrailPoint[] = trailRaw.map(item => {
    const p = item as Record<string, unknown>;
    return {
      latitude: Number(p.latitude),
      longitude: Number(p.longitude),
      accuracyMeters: p.accuracyMeters != null ? Number(p.accuracyMeters) : null,
      capturedAt: p.capturedAt != null ? String(p.capturedAt) : undefined
    };
  });
  const assigned = raw.assignedTo as Record<string, unknown> | null | undefined;
  const lead = raw.lead as Record<string, unknown> | null | undefined;
  const client = raw.client as Record<string, unknown> | null | undefined;
  return {
    id: String(raw.id ?? raw._id ?? ""),
    type: raw.type as SalesVisit["type"],
    visitStatus: raw.visitStatus as SalesVisit["visitStatus"],
    visitStatusLabel: raw.visitStatusLabel != null ? String(raw.visitStatusLabel) : undefined,
    notes: raw.notes != null ? String(raw.notes) : "",
    partyName: raw.partyName != null ? String(raw.partyName) : undefined,
    assignedTo: assigned
      ? { id: String(assigned.id ?? assigned._id ?? ""), name: String(assigned.name ?? "") }
      : null,
    lead: lead ? { id: String(lead.id ?? lead._id ?? ""), companyName: String(lead.companyName ?? "") } : null,
    client: client
      ? { id: String(client.id ?? client._id ?? ""), companyName: String(client.companyName ?? "") }
      : null,
    meetingStartedAt: raw.meetingStartedAt != null ? String(raw.meetingStartedAt) : null,
    meetingCompletedAt: raw.meetingCompletedAt != null ? String(raw.meetingCompletedAt) : null,
    startAddress: raw.startAddress != null ? String(raw.startAddress) : "",
    endAddress: raw.endAddress != null ? String(raw.endAddress) : "",
    startLatitude: raw.startLatitude != null ? Number(raw.startLatitude) : null,
    startLongitude: raw.startLongitude != null ? Number(raw.startLongitude) : null,
    endLatitude: raw.endLatitude != null ? Number(raw.endLatitude) : null,
    endLongitude: raw.endLongitude != null ? Number(raw.endLongitude) : null,
    endDistanceMeters: raw.endDistanceMeters != null ? Number(raw.endDistanceMeters) : null,
    startDistanceFromOfficeMeters:
      raw.startDistanceFromOfficeMeters != null ? Number(raw.startDistanceFromOfficeMeters) : null,
    durationMinutes: raw.durationMinutes != null ? Number(raw.durationMinutes) : null,
    trailPointCount: raw.trailPointCount != null ? Number(raw.trailPointCount) : trail.length,
    trail,
    attachments: Array.isArray(raw.attachments)
      ? (raw.attachments as Record<string, unknown>[])
          .map(att => {
            const id = att.id ?? att._id;
            if (id == null) return null;
            return {
              id: String(id),
              fileName: String(att.fileName ?? "attachment"),
              mimeType: att.mimeType != null ? String(att.mimeType) : "",
              size: att.size != null ? Number(att.size) : 0,
              kind: att.kind != null ? String(att.kind) : "document",
              uploadedAt: att.uploadedAt != null ? String(att.uploadedAt) : null
            };
          })
          .filter((a): a is NonNullable<typeof a> => a != null)
      : []
  };
}

export async function listSalesVisits(params?: {
  from?: string;
  to?: string;
  assignedToUserId?: string;
}): Promise<{
  visits: SalesVisit[];
  onSiteCompletedCount: number;
  inMeetingCount: number;
}> {
  const response = await apiClient.get("/sales/visits", { params });
  const data = unwrapApiData<{
    visits?: unknown[];
    onSiteCompletedCount?: number;
    inMeetingCount?: number;
  }>(response.data);
  return {
    visits: (data.visits ?? []).map(row => mapApiVisit(row as Record<string, unknown>)),
    onSiteCompletedCount: Number(data.onSiteCompletedCount) || 0,
    inMeetingCount: Number(data.inMeetingCount) || 0
  };
}

export async function getSalesVisit(id: string): Promise<SalesVisit> {
  const response = await apiClient.get(`/sales/visits/${id}`);
  const data = unwrapApiData<{ visit?: Record<string, unknown> }>(response.data);
  if (!data.visit) {
    throw new Error("Visit not found");
  }
  return mapApiVisit(data.visit);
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

export interface ActivityTypeCounts {
  total: number;
  call: number;
  meeting: number;
  online_meeting: number;
  other: number;
  feedback: number;
  tbro: number;
}

export interface BookedMeetingRow {
  id: string;
  dueAt?: string | null;
  createdAt?: string | null;
  completedAt?: string | null;
  tbroAt?: string | null;
  type?: string;
  meetingPurpose?: string;
  companyName: string;
  assigneeName?: string;
  leadId?: string | null;
  clientId?: string | null;
}

export interface BookedMeetingDashboard {
  bookedMeetings: {
    open: number;
    dueToday: number;
    completedToday: number;
    completedLast30: number;
    upcoming: BookedMeetingRow[];
    recentCompleted?: BookedMeetingRow[];
    completedInRange?: number;
  };
  followUpsOnBookings: {
    today: ActivityTypeCounts;
    last30: ActivityTypeCounts;
    recent: BookedMeetingRow[];
    purposeToday?: Record<string, number>;
    purposeInRange?: Record<string, number>;
    purposeLast30?: Record<string, number>;
  };
  activityDone: {
    today: ActivityTypeCounts;
    last30: ActivityTypeCounts;
    recent: BookedMeetingRow[];
  };
  tbroFollowUps?: {
    upcoming: number;
    dueToday: number;
    inRange: number;
    upcomingRows: BookedMeetingRow[];
  };
  charts?: BookedMeetingCharts;
}

export interface BookedMeetingPersonStats extends ActivityTypeCounts {
  userId: string;
  name: string;
  open: number;
  done: number;
  activity: number;
}

export interface BookedMeetingTrendPoint extends ActivityTypeCounts {
  date: string;
  shortLabel: string;
  bookingsDone: number;
  updates: number;
}

export interface BookedMeetingCharts {
  bucket: "day" | "week";
  trend: BookedMeetingTrendPoint[];
  byPerson: BookedMeetingPersonStats[];
  byPurpose: Array<{ purpose: string; count: number; done: number; open: number }>;
  byFollowUpPurpose?: Array<{ purpose: string; count: number }>;
}

const EMPTY_TYPES: ActivityTypeCounts = {
  total: 0,
  call: 0,
  meeting: 0,
  online_meeting: 0,
  other: 0,
  feedback: 0,
  tbro: 0
};

export type BookedMeetingDashboardParams = {
  assignedUserId?: string;
  from?: string;
  to?: string;
  types?: string;
};

export interface ActivityDetailRow {
  id: string;
  type?: string;
  createdAt?: string | null;
  dueAt?: string | null;
  completedAt?: string | null;
  meetingPurpose?: string;
  companyName?: string;
  assigneeName?: string;
  clientId?: string | null;
  leadId?: string | null;
  status?: "done" | "pending";
  isBookedMeeting?: boolean;
  notes?: string;
  outcome?: string;
  visitStatus?: string;
  tbroAt?: string | null;
  createdByName?: string;
}

export interface ActivityPartyGroup {
  partyKey: string;
  partyKind: "client" | "lead" | "unknown" | string;
  companyName: string;
  contactName?: string;
  code?: string;
  clientId?: string | null;
  leadId?: string | null;
  activityCount?: number;
  doneCount?: number;
  pendingCount?: number;
  doneActivities?: ActivityDetailRow[];
  pendingActivities?: ActivityDetailRow[];
}

export interface ActivityRowsPage {
  counts: { done: number; pending: number };
  groups: ActivityPartyGroup[];
  total: number;
  activityTotal: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type ActivityRowsParams = BookedMeetingDashboardParams & {
  kind: string;
  status?: "done" | "pending";
  window?: "range" | "today" | "laterToday" | "open";
  audience?: "updates" | "onBookings" | "bookings";
  purpose?: string;
  q?: string;
  page?: number;
  limit?: number;
};

export async function getBookedMeetingActivityRows(params: ActivityRowsParams): Promise<ActivityRowsPage> {
  const response = await apiClient.get("/sales/activity-summary/rows", { params });
  const data = unwrapApiData<Partial<ActivityRowsPage>>(response.data);
  return {
    counts: {
      done: Number(data.counts?.done) || 0,
      pending: Number(data.counts?.pending) || 0
    },
    groups: Array.isArray(data.groups) ? data.groups : [],
    total: Number(data.total) || 0,
    activityTotal: Number(data.activityTotal) || 0,
    page: Number(data.page) || 1,
    limit: Number(data.limit) || 5,
    totalPages: Number(data.totalPages) || 1
  };
}

export async function getBookedMeetingDashboard(
  params?: BookedMeetingDashboardParams
): Promise<BookedMeetingDashboard> {
  const response = await apiClient.get("/sales/activity-summary", { params });
  const data = unwrapApiData<Partial<BookedMeetingDashboard>>(response.data);
  return {
    bookedMeetings: {
      open: data.bookedMeetings?.open ?? 0,
      dueToday: data.bookedMeetings?.dueToday ?? 0,
      completedToday: data.bookedMeetings?.completedToday ?? 0,
      completedLast30: data.bookedMeetings?.completedLast30 ?? 0,
      completedInRange: data.bookedMeetings?.completedInRange ?? data.bookedMeetings?.completedLast30 ?? 0,
      upcoming: data.bookedMeetings?.upcoming ?? [],
      recentCompleted: data.bookedMeetings?.recentCompleted ?? []
    },
    followUpsOnBookings: {
      today: data.followUpsOnBookings?.today ?? EMPTY_TYPES,
      last30: data.followUpsOnBookings?.last30 ?? EMPTY_TYPES,
      recent: data.followUpsOnBookings?.recent ?? [],
      purposeToday: data.followUpsOnBookings?.purposeToday,
      purposeInRange: data.followUpsOnBookings?.purposeInRange,
      purposeLast30: data.followUpsOnBookings?.purposeLast30
    },
    activityDone: {
      today: data.activityDone?.today ?? EMPTY_TYPES,
      last30: data.activityDone?.last30 ?? EMPTY_TYPES,
      recent: data.activityDone?.recent ?? []
    },
    tbroFollowUps: {
      upcoming: data.tbroFollowUps?.upcoming ?? 0,
      dueToday: data.tbroFollowUps?.dueToday ?? 0,
      inRange: data.tbroFollowUps?.inRange ?? 0,
      upcomingRows: data.tbroFollowUps?.upcomingRows ?? []
    },
    charts: data.charts
      ? {
          bucket: data.charts.bucket === "week" ? "week" : "day",
          trend: data.charts.trend ?? [],
          byPerson: data.charts.byPerson ?? [],
          byPurpose: data.charts.byPurpose ?? [],
          byFollowUpPurpose: data.charts.byFollowUpPurpose ?? []
        }
      : undefined
  };
}
