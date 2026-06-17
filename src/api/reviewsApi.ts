import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface ReviewCycleRow {
  id: string;
  title?: string;
  monthKey?: string;
  status?: string;
  employeeName?: string;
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
      status: r.status != null ? String(r.status) : undefined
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
      employeeName: employee?.name != null ? String(employee.name) : undefined
    };
  });
}
