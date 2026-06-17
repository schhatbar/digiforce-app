import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface ClientFeedbackSummary {
  totalFeedbacks: number;
  actionRequiredCount: number;
  pendingActions: number;
  inProgressActions: number;
  doneActions: number;
}

export interface ClientFeedbackRow {
  id: string;
  clientId?: string;
  clientName?: string;
  feedbackDate?: string;
  feedbackText?: string;
  isActionRequired?: boolean;
  actionRequired?: string;
  assigneeName?: string;
}

export interface ClientFeedbackDashboard {
  summary: ClientFeedbackSummary;
  recentFeedbacks: ClientFeedbackRow[];
}

export async function getClientFeedbackDashboard(params?: {
  page?: number;
  pageSize?: number;
  actionStatus?: string;
}): Promise<ClientFeedbackDashboard> {
  const response = await apiClient.get("/dashboard/client-feedback", { params });
  const data = unwrapApiData<{
    summary?: Record<string, number>;
    recentFeedbacks?: unknown[];
  }>(response.data);

  const summaryRaw = data.summary ?? {};
  const summary: ClientFeedbackSummary = {
    totalFeedbacks: summaryRaw.totalFeedbacks ?? 0,
    actionRequiredCount: summaryRaw.actionRequiredCount ?? 0,
    pendingActions: summaryRaw.pendingActions ?? 0,
    inProgressActions: summaryRaw.inProgressActions ?? 0,
    doneActions: summaryRaw.doneActions ?? 0
  };

  const recentFeedbacks = (data.recentFeedbacks ?? []).map(row => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r._id ?? r.id),
      clientId: r.clientId != null ? String(r.clientId) : undefined,
      clientName: r.clientName != null ? String(r.clientName) : undefined,
      feedbackDate: r.feedbackDate != null ? String(r.feedbackDate) : undefined,
      feedbackText: r.feedbackText != null ? String(r.feedbackText) : undefined,
      isActionRequired: Boolean(r.isActionRequired),
      actionRequired: r.actionRequired != null ? String(r.actionRequired) : undefined,
      assigneeName: r.assigneeName != null ? String(r.assigneeName) : undefined
    };
  });

  return { summary, recentFeedbacks };
}
