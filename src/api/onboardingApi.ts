import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface OnboardingInternRow {
  id: string;
  name: string;
  progressPercent?: number;
  status?: string;
}

export interface OnboardingTaskRow {
  id: string;
  title: string;
  status?: string;
  dueDate?: string;
}

export async function getOnboardingTeamStats(): Promise<Record<string, number>> {
  const response = await apiClient.get("/onboarding/dashboard/stats", {
    params: { scope: "team" }
  });
  return unwrapApiData<Record<string, number>>(response.data);
}

export async function listOnboardingInterns(): Promise<OnboardingInternRow[]> {
  const response = await apiClient.get("/onboarding/interns");
  const data = unwrapApiData<{ interns?: unknown[] }>(response.data);
  return (data.interns ?? []).map(row => {
    const r = row as Record<string, unknown>;
    const user = r.userId as Record<string, unknown> | undefined;
    return {
      id: String(r._id ?? r.id ?? user?._id),
      name: String(user?.name ?? r.name ?? "Intern"),
      progressPercent:
        typeof r.progressPercent === "number" ? r.progressPercent : undefined,
      status: r.status != null ? String(r.status) : undefined
    };
  });
}

export async function getMyOnboardingChecklist(): Promise<OnboardingTaskRow[]> {
  const response = await apiClient.get("/onboarding/me/board");
  const data = unwrapApiData<{ tasks?: unknown[]; checklist?: unknown[] }>(response.data);
  const rows = data.tasks ?? data.checklist ?? [];
  return rows.map(row => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r._id ?? r.id),
      title: String(r.title ?? r.name ?? "Task"),
      status: r.status != null ? String(r.status) : undefined,
      dueDate: r.dueDate != null ? String(r.dueDate) : undefined
    };
  });
}
