import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface JobRow {
  id: string;
  title: string;
  department?: string;
  location?: string;
  status?: string;
  applicationCount?: number;
}

export async function listJobs(params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}): Promise<JobRow[]> {
  const response = await apiClient.get("/jobs", { params });
  const data = unwrapApiData<{ jobs?: unknown[] }>(response.data);
  return (data.jobs ?? []).map(row => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r._id ?? r.id),
      title: String(r.title ?? "Job"),
      department: r.department != null ? String(r.department) : undefined,
      location: r.location != null ? String(r.location) : undefined,
      status: r.status != null ? String(r.status) : undefined,
      applicationCount:
        typeof r.applicationCount === "number" ? r.applicationCount : undefined
    };
  });
}

export async function getJob(id: string): Promise<JobRow & { description?: string }> {
  const response = await apiClient.get(`/jobs/${id}`);
  const data = unwrapApiData<Record<string, unknown>>(response.data);
  const job = (data.job ?? data) as Record<string, unknown>;
  return {
    id: String(job._id ?? job.id),
    title: String(job.title ?? "Job"),
    department: job.department != null ? String(job.department) : undefined,
    location: job.location != null ? String(job.location) : undefined,
    status: job.status != null ? String(job.status) : undefined,
    description: job.description != null ? String(job.description) : undefined
  };
}

export async function getRecruitmentDashboardStats(): Promise<Record<string, number>> {
  const response = await apiClient.get("/dashboard/stats");
  const data = unwrapApiData<Record<string, unknown>>(response.data);
  const stats = (data.stats ?? data) as Record<string, number>;
  return stats;
}
