import { apiClient } from "./client";
import type { FollowUpType, LeadType, SalesFollowUp, SalesLead, SpancoStage } from "@types/domain";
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

export async function getSalesUserPicker(): Promise<SalesPickerUser[]> {
  const response = await apiClient.get("/sales/users/picker");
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

export interface CreateLeadInput {
  companyName: string;
  contactName?: string;
  email?: string;
  phone: string;
  notes?: string;
  location?: string;
  productPitch?: string;
  callingFeedback?: string;
  leadType?: LeadType;
  stage?: SpancoStage;
  followUpAt?: string;
  meetingAt?: string;
  assignedUserIds?: string[];
  linkedClientId?: string;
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

export async function patchLead(
  leadId: string,
  body: Partial<CreateLeadInput> & { notes?: string; callingFeedback?: string; leadType?: LeadType }
): Promise<SalesLead> {
  const response = await apiClient.patch(`/sales/leads/${leadId}`, body);
  const data = unwrapApiData<{ lead: unknown }>(response.data);
  return mapApiLead(data.lead as Parameters<typeof mapApiLead>[0]);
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
