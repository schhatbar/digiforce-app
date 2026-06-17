import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface InterviewRow {
  id: string;
  status?: string;
  type?: string;
  scheduledAt?: string;
  candidateName?: string;
  jobTitle?: string;
}

export async function listInterviews(params?: {
  page?: number;
  limit?: number;
  status?: string;
  from?: string;
  to?: string;
}): Promise<InterviewRow[]> {
  const response = await apiClient.get("/interviews", { params });
  const data = unwrapApiData<{ interviews?: unknown[] }>(response.data);
  return (data.interviews ?? []).map(row => {
    const r = row as Record<string, unknown>;
    const application = r.applicationId as Record<string, unknown> | undefined;
    const candidate = application?.candidateId as Record<string, unknown> | undefined;
    const job = application?.jobId as Record<string, unknown> | undefined;
    return {
      id: String(r._id ?? r.id),
      status: r.status != null ? String(r.status) : undefined,
      type: r.type != null ? String(r.type) : undefined,
      scheduledAt: r.scheduledAt != null ? String(r.scheduledAt) : undefined,
      candidateName: candidate?.name != null ? String(candidate.name) : undefined,
      jobTitle: job?.title != null ? String(job.title) : undefined
    };
  });
}

export async function getInterview(id: string): Promise<InterviewRow & { notes?: string }> {
  const response = await apiClient.get(`/interviews/${id}`);
  const data = unwrapApiData<{ interview?: Record<string, unknown> }>(response.data);
  const r = data.interview ?? (unwrapApiData<Record<string, unknown>>(response.data) as Record<string, unknown>);
  return {
    id: String(r._id ?? r.id),
    status: r.status != null ? String(r.status) : undefined,
    type: r.type != null ? String(r.type) : undefined,
    scheduledAt: r.scheduledAt != null ? String(r.scheduledAt) : undefined,
    notes: r.notes != null ? String(r.notes) : undefined
  };
}
