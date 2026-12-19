import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";
import { displayRef } from "@utils/displayValue";
import { customFieldsOf } from "@utils/customFieldFormat";

export interface JobRow {
  /** The company's own fields (custom fields): { key: value }. Shown read-only. */
  customFields?: Record<string, unknown>;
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
      department: displayRef(r.department),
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
    customFields: customFieldsOf(job),
    id: String(job._id ?? job.id),
    title: String(job.title ?? "Job"),
    department: displayRef(job.department),
    location: job.location != null ? String(job.location) : undefined,
    status: job.status != null ? String(job.status) : undefined,
    description: job.description != null ? String(job.description) : undefined
  };
}

export interface RecentCandidateRow {
  id: string;
  name: string;
  email?: string;
  status?: string;
  location?: string;
  createdAt?: string;
}

export interface RecruitmentDashboardStats {
  total: number;
  byStatus: Record<string, number>;
  recentCandidates: RecentCandidateRow[];
}

function mapRecentCandidate(raw: unknown): RecentCandidateRow {
  const r = raw as Record<string, unknown>;
  return {
    id: String(r._id ?? r.id ?? r.email ?? r.name ?? ""),
    name: String(r.name ?? "Candidate"),
    email: r.email != null ? String(r.email) : undefined,
    status: r.status != null ? String(r.status) : undefined,
    location: r.location != null ? String(r.location) : undefined,
    createdAt: r.createdAt != null ? String(r.createdAt) : undefined
  };
}

export async function getRecruitmentDashboardStats(): Promise<RecruitmentDashboardStats> {
  const response = await apiClient.get("/dashboard/stats");
  const data = unwrapApiData<Record<string, unknown>>(response.data);
  const stats = (data.stats ?? data) as Record<string, unknown>;
  const byStatusRaw = stats.byStatus;
  const byStatus: Record<string, number> = {};
  if (byStatusRaw != null && typeof byStatusRaw === "object" && !Array.isArray(byStatusRaw)) {
    for (const [key, value] of Object.entries(byStatusRaw as Record<string, unknown>)) {
      const n = Number(value);
      if (Number.isFinite(n)) byStatus[key] = n;
    }
  }
  const recentRaw = stats.recentCandidates;
  const recentCandidates = Array.isArray(recentRaw)
    ? recentRaw.map(mapRecentCandidate).filter(c => c.id !== "")
    : [];
  return {
    total: Number(stats.total) || 0,
    byStatus,
    recentCandidates
  };
}
