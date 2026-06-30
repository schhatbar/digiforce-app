import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface ReviewCycleRow {
  id: string;
  title?: string;
  monthKey?: string;
  status?: string;
  state?: string;
  employeeName?: string;
}

export interface ReviewCycleDetail {
  cycle: Record<string, unknown>;
  employee?: Record<string, unknown> | null;
  manager?: Record<string, unknown> | null;
  actionItems: unknown[];
  goals: unknown[];
  skills: unknown[];
  events: unknown[];
}

export async function listMyReviews(): Promise<ReviewCycleRow[]> {
  const response = await apiClient.get("/reviews/mine");
  const data = unwrapApiData<{ cycles?: unknown[] }>(response.data);
  return (data.cycles ?? []).map(row => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r._id ?? r.id),
      title: r.title != null ? String(r.title) : undefined,
      monthKey: r.monthKey != null ? String(r.monthKey) : undefined,
      status: r.status != null ? String(r.status) : undefined,
      state: r.state != null ? String(r.state) : undefined
    };
  });
}

export async function listTeamReviews(monthKey?: string): Promise<ReviewCycleRow[]> {
  const response = await apiClient.get("/reviews/team", { params: { monthKey } });
  const data = unwrapApiData<{ cycles?: unknown[] }>(response.data);
  return (data.cycles ?? []).map(row => {
    const r = row as Record<string, unknown>;
    const employee = r.employeeId as Record<string, unknown> | undefined;
    return {
      id: String(r._id ?? r.id),
      title: r.title != null ? String(r.title) : undefined,
      monthKey: r.monthKey != null ? String(r.monthKey) : undefined,
      status: r.status != null ? String(r.status) : undefined,
      state: r.state != null ? String(r.state) : undefined,
      employeeName: employee?.name != null ? String(employee.name) : undefined
    };
  });
}

export async function getReview(id: string): Promise<ReviewCycleDetail> {
  const response = await apiClient.get(`/reviews/${id}`);
  const data = unwrapApiData<ReviewCycleDetail>(response.data);
  return {
    cycle: data.cycle ?? {},
    employee: data.employee ?? null,
    manager: data.manager ?? null,
    actionItems: data.actionItems ?? [],
    goals: data.goals ?? [],
    skills: data.skills ?? [],
    events: data.events ?? []
  };
}

export async function startReview(id: string): Promise<Record<string, unknown>> {
  const response = await apiClient.post(`/reviews/${id}/start`);
  const data = unwrapApiData<{ cycle?: Record<string, unknown> }>(response.data);
  return data.cycle ?? {};
}

export async function submitReview(id: string): Promise<Record<string, unknown>> {
  const response = await apiClient.post(`/reviews/${id}/submit`);
  const data = unwrapApiData<{ cycle?: Record<string, unknown> }>(response.data);
  return data.cycle ?? {};
}

export async function archiveReview(id: string): Promise<Record<string, unknown>> {
  const response = await apiClient.post(`/reviews/${id}/archive`);
  const data = unwrapApiData<Record<string, unknown>>(response.data);
  return data;
}

export async function markNoShow(id: string, reason?: string): Promise<Record<string, unknown>> {
  const response = await apiClient.post(`/reviews/${id}/no-show`, { reason });
  const data = unwrapApiData<{ cycle?: Record<string, unknown> }>(response.data);
  return data.cycle ?? {};
}
