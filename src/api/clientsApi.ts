import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";
import { displayRef } from "@utils/displayValue";
import type { FeedbackActionRequired } from "./clientFeedbackApi";
import { customFieldsOf } from "@utils/customFieldFormat";

export interface Client {
  /** The company's own fields (custom fields): { key: value }. Shown read-only. */
  customFields?: Record<string, unknown>;
  id: string;
  companyName: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  status?: string;
  serviceType?: string;
  code?: string;
  categoryName?: string;
}

export interface ClientsListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}

export interface ClientsListSummary {
  total: number;
  draft: number;
  active: number;
  inactive: number;
  onHold: number;
}

export interface ClientFeedbackEntry {
  id: string;
  feedbackDate?: string;
  feedbackText?: string;
  isActionRequired?: boolean;
  actionNote?: string;
  actionRequired?: FeedbackActionRequired;
  addedByName?: string;
  addedByEmail?: string;
}

function mapActionRequired(raw: unknown): FeedbackActionRequired | undefined {
  if (raw == null || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  const assignedTo = r.assignedTo as Record<string, unknown> | undefined;
  return {
    status: r.status != null ? String(r.status) : undefined,
    actionType: r.actionType != null ? String(r.actionType) : undefined,
    priority: r.priority != null ? String(r.priority) : undefined,
    dueDate: r.dueDate != null ? String(r.dueDate) : undefined,
    assigneeName: assignedTo?.name != null ? String(assignedTo.name) : undefined,
    assigneeEmail: assignedTo?.email != null ? String(assignedTo.email) : undefined
  };
}

function mapClientFeedbackEntry(row: unknown): ClientFeedbackEntry {
  const r = row as Record<string, unknown>;
  const addedBy = r.addedBy as Record<string, unknown> | undefined;
  return {
    id: String(r._id ?? r.id),
    feedbackDate: r.feedbackDate != null ? String(r.feedbackDate) : undefined,
    feedbackText: r.feedbackText != null ? String(r.feedbackText) : undefined,
    isActionRequired: Boolean(r.isActionRequired),
    actionNote: r.actionNote != null ? String(r.actionNote) : undefined,
    actionRequired: mapActionRequired(r.actionRequired),
    addedByName: addedBy?.name != null ? String(addedBy.name) : undefined,
    addedByEmail: addedBy?.email != null ? String(addedBy.email) : undefined
  };
}

function mapClient(raw: Record<string, unknown>): Client {
  const id = raw._id ?? raw.id;
  const category = raw.categoryId as Record<string, unknown> | string | null | undefined;
  let categoryName: string | undefined;
  if (category && typeof category === "object") {
    categoryName =
      category.name != null
        ? String(category.name)
        : category.code != null
          ? String(category.code)
          : undefined;
  }
  return {
    customFields: customFieldsOf(raw),
    id: String(id),
    companyName: String(raw.companyName ?? "Client"),
    contactPerson: displayRef(raw.contactPerson),
    email: raw.email != null ? String(raw.email) : undefined,
    phone: raw.phone != null ? String(raw.phone) : undefined,
    status: raw.status != null ? String(raw.status) : undefined,
    serviceType: raw.serviceType != null ? String(raw.serviceType) : undefined,
    code: raw.code != null ? String(raw.code) : undefined,
    categoryName
  };
}

export async function listClients(params?: ClientsListParams): Promise<{
  clients: Client[];
  total: number;
  summary: ClientsListSummary;
}> {
  const response = await apiClient.get("/clients", { params });
  const data = unwrapApiData<{
    clients?: unknown[];
    pagination?: { total?: number };
    summary?: Partial<ClientsListSummary>;
  }>(response.data);
  const clients = (data.clients ?? []).map(row => mapClient(row as Record<string, unknown>));
  const summary: ClientsListSummary = {
    total: Number(data.summary?.total) || clients.length,
    draft: Number(data.summary?.draft) || 0,
    active: Number(data.summary?.active) || 0,
    inactive: Number(data.summary?.inactive) || 0,
    onHold: Number(data.summary?.onHold) || 0
  };
  return { clients, total: data.pagination?.total ?? clients.length, summary };
}

export async function getClient(id: string): Promise<Client & { feedbackCount?: number }> {
  const response = await apiClient.get(`/clients/${id}`);
  const data = unwrapApiData<{ client: Record<string, unknown>; feedbackCount?: number }>(
    response.data
  );
  return { ...mapClient(data.client), feedbackCount: data.feedbackCount };
}

export interface CreateClientInput {
  companyName: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  serviceType?: string;
  status?: string;
}

export async function createClient(body: CreateClientInput): Promise<Client> {
  const response = await apiClient.post("/clients", body);
  const data = unwrapApiData<{ client: Record<string, unknown> }>(response.data);
  return mapClient(data.client);
}

export async function updateClient(id: string, body: Partial<CreateClientInput>): Promise<Client> {
  const response = await apiClient.put(`/clients/${id}`, body);
  const data = unwrapApiData<{ client: Record<string, unknown> }>(response.data);
  return mapClient(data.client);
}

export async function listClientFeedback(clientId: string): Promise<{
  feedback: ClientFeedbackEntry[];
  count: number;
}> {
  const response = await apiClient.get(`/clients/${clientId}/feedback`);
  const data = unwrapApiData<{ feedback?: unknown[]; count?: number }>(response.data);
  const feedback = (data.feedback ?? []).map(mapClientFeedbackEntry);
  return { feedback, count: data.count ?? feedback.length };
}

export interface UpdateFeedbackActionInput {
  isActionRequired?: boolean;
  actionNote?: string;
  actionRequired?: {
    actionType?: string;
    priority?: string;
    status?: string;
    dueDate?: string;
    assignedTo?: string;
  };
}

export async function updateFeedbackAction(
  clientId: string,
  feedbackId: string,
  body: UpdateFeedbackActionInput
): Promise<ClientFeedbackEntry> {
  const response = await apiClient.patch(
    `/clients/${clientId}/feedback/${feedbackId}/action`,
    body
  );
  const data = unwrapApiData<{ feedback?: unknown }>(response.data);
  return mapClientFeedbackEntry(data.feedback ?? {});
}

export async function addFeedbackActionComment(
  clientId: string,
  feedbackId: string,
  body: { text: string; mentionedUserIds?: string[] }
): Promise<ClientFeedbackEntry> {
  const response = await apiClient.post(
    `/clients/${clientId}/feedback/${feedbackId}/comments`,
    body
  );
  const data = unwrapApiData<{ feedback?: unknown }>(response.data);
  return mapClientFeedbackEntry(data.feedback ?? {});
}
