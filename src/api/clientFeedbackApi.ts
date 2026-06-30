import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface ClientFeedbackSummary {
  totalFeedbacks: number;
  actionRequiredCount: number;
  pendingActions: number;
  inProgressActions: number;
  doneActions: number;
  noActionFeedbacks?: number;
}

export interface FeedbackActionRequired {
  status?: string;
  actionType?: string;
  priority?: string;
  dueDate?: string;
  assigneeName?: string;
  assigneeEmail?: string;
}

export interface ClientFeedbackRow {
  id: string;
  clientId?: string;
  clientName?: string;
  feedbackDate?: string;
  feedbackText?: string;
  isActionRequired?: boolean;
  actionRequired?: FeedbackActionRequired;
  actionNote?: string;
  assigneeName?: string;
  addedByName?: string;
}

export interface ClientFeedbackPagination {
  total: number;
  page: number;
  pageSize: number;
  limit: number;
  totalPages: number;
}

export interface ClientFeedbackDashboard {
  summary: ClientFeedbackSummary;
  actionStatus?: Record<string, number>;
  recentFeedbacks: ClientFeedbackRow[];
  pagination: ClientFeedbackPagination;
}

function mapActionRequired(
  raw: unknown,
  assigneeName?: string,
  assigneeEmail?: string
): FeedbackActionRequired | undefined {
  if (raw == null || typeof raw !== "object") return undefined;
  const r = raw as Record<string, unknown>;
  const assignedTo = r.assignedTo as Record<string, unknown> | undefined;
  return {
    status: r.status != null ? String(r.status) : undefined,
    actionType: r.actionType != null ? String(r.actionType) : undefined,
    priority: r.priority != null ? String(r.priority) : undefined,
    dueDate: r.dueDate != null ? String(r.dueDate) : undefined,
    assigneeName:
      assigneeName ??
      (assignedTo?.name != null ? String(assignedTo.name) : undefined),
    assigneeEmail:
      assigneeEmail ??
      (assignedTo?.email != null ? String(assignedTo.email) : undefined)
  };
}

function mapClientFeedbackRow(row: unknown): ClientFeedbackRow {
  const r = row as Record<string, unknown>;
  const assigneeName =
    r.assigneeName != null
      ? String(r.assigneeName)
      : undefined;
  return {
    id: String(r._id ?? r.id),
    clientId: r.clientId != null ? String(r.clientId) : undefined,
    clientName: r.clientName != null ? String(r.clientName) : undefined,
    feedbackDate: r.feedbackDate != null ? String(r.feedbackDate) : undefined,
    feedbackText: r.feedbackText != null ? String(r.feedbackText) : undefined,
    isActionRequired: Boolean(r.isActionRequired),
    actionRequired: mapActionRequired(
      r.actionRequired,
      assigneeName,
      r.assigneeEmail != null ? String(r.assigneeEmail) : undefined
    ),
    actionNote: r.actionNote != null ? String(r.actionNote) : undefined,
    assigneeName,
    addedByName: r.addedByName != null ? String(r.addedByName) : undefined
  };
}

export async function getClientFeedbackDashboard(params?: {
  page?: number;
  pageSize?: number;
  limit?: number;
  actionStatus?: string;
  actionType?: string;
}): Promise<ClientFeedbackDashboard> {
  const response = await apiClient.get("/dashboard/client-feedback", { params });
  const data = unwrapApiData<{
    summary?: Record<string, number>;
    actionStatus?: Record<string, number>;
    recentFeedbacks?: unknown[];
    pagination?: Partial<ClientFeedbackPagination>;
  }>(response.data);

  const summaryRaw = data.summary ?? {};
  const summary: ClientFeedbackSummary = {
    totalFeedbacks: summaryRaw.totalFeedbacks ?? 0,
    actionRequiredCount: summaryRaw.actionRequiredCount ?? 0,
    pendingActions: summaryRaw.pendingActions ?? 0,
    inProgressActions: summaryRaw.inProgressActions ?? 0,
    doneActions: summaryRaw.doneActions ?? 0,
    noActionFeedbacks: summaryRaw.noActionFeedbacks ?? 0
  };

  const paginationRaw = data.pagination ?? {};
  const pageSize = paginationRaw.pageSize ?? paginationRaw.limit ?? params?.pageSize ?? 10;
  const pagination: ClientFeedbackPagination = {
    total: paginationRaw.total ?? 0,
    page: paginationRaw.page ?? params?.page ?? 1,
    pageSize,
    limit: paginationRaw.limit ?? pageSize,
    totalPages: paginationRaw.totalPages ?? 1
  };

  const recentFeedbacks = (data.recentFeedbacks ?? []).map(mapClientFeedbackRow);

  return {
    summary,
    actionStatus: data.actionStatus,
    recentFeedbacks,
    pagination
  };
}
