import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface AnalyticsOverview {
  totalApplications: number;
  hired: number;
  rejected: number;
  inProgress: number;
  avgTimeToHireDays: number | null;
  activeJobs: number;
  totalJobs: number;
  interviewsThisWeek: number;
  totalCandidates: number;
}

export interface AnalyticsSummary {
  overview: AnalyticsOverview;
  funnel: Array<{ status: string; count: number }>;
  topJobs: Array<{ jobTitle?: string; count?: number }>;
  recentHires: Array<{ candidateName?: string; jobTitle?: string; hiredAt?: string }>;
}

export interface LeaveReportRow {
  requesterName?: string;
  requesterEmail?: string;
  leaveTypeCode?: string;
  totalUnits?: number;
  totalCount?: number;
}

export interface LeaveReportsSummary {
  year: number;
  rows: LeaveReportRow[];
}

export interface UserActivitySummary {
  range?: { from?: string; to?: string };
  countsByType: Record<string, number>;
  byDay: Array<{ _id?: string; count?: number }>;
}

export async function getAnalyticsSummary(): Promise<AnalyticsSummary> {
  const response = await apiClient.get("/analytics");
  const data = unwrapApiData<Record<string, unknown>>(response.data);
  const overviewRaw = (data.overview ?? {}) as Record<string, unknown>;
  return {
    overview: {
      totalApplications: Number(overviewRaw.totalApplications) || 0,
      hired: Number(overviewRaw.hired) || 0,
      rejected: Number(overviewRaw.rejected) || 0,
      inProgress: Number(overviewRaw.inProgress) || 0,
      avgTimeToHireDays:
        overviewRaw.avgTimeToHireDays != null ? Number(overviewRaw.avgTimeToHireDays) : null,
      activeJobs: Number(overviewRaw.activeJobs) || 0,
      totalJobs: Number(overviewRaw.totalJobs) || 0,
      interviewsThisWeek: Number(overviewRaw.interviewsThisWeek) || 0,
      totalCandidates: Number(overviewRaw.totalCandidates) || 0
    },
    funnel: Array.isArray(data.funnel) ? (data.funnel as AnalyticsSummary["funnel"]) : [],
    topJobs: Array.isArray(data.topJobs) ? (data.topJobs as AnalyticsSummary["topJobs"]) : [],
    recentHires: Array.isArray(data.recentHires)
      ? (data.recentHires as AnalyticsSummary["recentHires"])
      : []
  };
}

export async function getUserActivitySummary(params?: {
  from?: string;
  to?: string;
}): Promise<UserActivitySummary> {
  const response = await apiClient.get("/user-activity/summary", { params });
  const data = unwrapApiData<Record<string, unknown>>(response.data);
  const countsRaw = data.countsByType;
  const countsByType: Record<string, number> = {};
  if (countsRaw != null && typeof countsRaw === "object") {
    for (const [key, value] of Object.entries(countsRaw as Record<string, unknown>)) {
      const n = Number(value);
      if (Number.isFinite(n)) countsByType[key] = n;
    }
  }
  return {
    range: data.range as UserActivitySummary["range"],
    countsByType,
    byDay: Array.isArray(data.byDay) ? (data.byDay as UserActivitySummary["byDay"]) : []
  };
}

export async function getLeaveReportsSummary(params?: {
  year?: number;
}): Promise<LeaveReportsSummary> {
  const response = await apiClient.get("/leave-reports/summary", { params });
  const data = unwrapApiData<Record<string, unknown>>(response.data);
  const rows = Array.isArray(data.rows) ? (data.rows as LeaveReportRow[]) : [];
  return {
    year: Number(data.year) || new Date().getFullYear(),
    rows
  };
}
