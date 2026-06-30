import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";
import { displayRef } from "@utils/displayValue";

export interface OnboardingInternRow {
  id: string;
  userId?: string;
  name: string;
  progressPercent?: number;
  status?: string;
  designation?: string;
}

export interface OnboardingTaskRow {
  id: string;
  title: string;
  status?: string;
  dueDate?: string;
  description?: string;
  priority?: string;
  programWeek?: number;
}

export interface OnboardingBoard {
  userId?: string;
  employeeId?: string | null;
  tasks: OnboardingTaskRow[];
  columns?: Record<string, unknown[]>;
  progress?: { done: number; total: number };
  plan?: Record<string, unknown> | null;
}

export interface OnboardingChecklistWeek {
  month?: number;
  week?: number;
  weekTheme?: string;
  weekLabel?: string;
  phase?: string;
  programWeek?: number;
  tasks: OnboardingTaskRow[];
}

export interface OnboardingChecklist {
  plan?: Record<string, unknown> | null;
  weeks: OnboardingChecklistWeek[];
  progress?: { done: number; total: number };
}

function mapOnboardingTask(row: unknown): OnboardingTaskRow {
  const r = row as Record<string, unknown>;
  return {
    id: String(r._id ?? r.id),
    title: String(r.titleDisplay ?? r.title ?? r.name ?? "Task"),
    status: r.status != null ? String(r.status) : undefined,
    dueDate: r.dueDate != null ? String(r.dueDate) : undefined,
    description: r.description != null ? String(r.description) : undefined,
    priority: r.priority != null ? String(r.priority) : undefined,
    programWeek: typeof r.programWeek === "number" ? r.programWeek : undefined
  };
}

function mapBoardPayload(data: Record<string, unknown>): OnboardingBoard {
  const rawTasks = data.tasks;
  const tasks = Array.isArray(rawTasks) ? rawTasks.map(mapOnboardingTask) : [];
  return {
    userId: data.userId != null ? String(data.userId) : undefined,
    employeeId: data.employeeId != null ? String(data.employeeId) : null,
    tasks,
    columns: data.columns as Record<string, unknown[]> | undefined,
    progress: data.progress as OnboardingBoard["progress"],
    plan: (data.plan as Record<string, unknown> | null) ?? null
  };
}

export interface OnboardingTeamSummary {
  activePlans?: number;
  totalTasks?: number;
  done?: number;
  overdue?: number;
  inProgress?: number;
  completionPct?: number;
  sops?: number;
}

export interface OnboardingTeamDashboardStats {
  scope?: string;
  summary: OnboardingTeamSummary;
  byStatus: Record<string, number>;
  byTrack: Record<string, number>;
}

function mapCountRecord(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (raw == null || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const n = Number(value);
    if (Number.isFinite(n)) out[key] = n;
  }
  return out;
}

export async function getOnboardingTeamStats(): Promise<OnboardingTeamDashboardStats> {
  const response = await apiClient.get("/onboarding/dashboard/stats", {
    params: { scope: "team" }
  });
  const data = unwrapApiData<Record<string, unknown>>(response.data);
  const summaryRaw = (data.summary ?? {}) as Record<string, unknown>;
  return {
    scope: data.scope != null ? String(data.scope) : undefined,
    summary: {
      activePlans: Number(summaryRaw.activePlans) || 0,
      totalTasks: Number(summaryRaw.totalTasks) || 0,
      done: Number(summaryRaw.done) || 0,
      overdue: Number(summaryRaw.overdue) || 0,
      inProgress: Number(summaryRaw.inProgress) || 0,
      completionPct: Number(summaryRaw.completionPct) || 0,
      sops: Number(summaryRaw.sops) || 0
    },
    byStatus: mapCountRecord(data.byStatus),
    byTrack: mapCountRecord(data.byTrack)
  };
}

export async function listOnboardingInterns(): Promise<OnboardingInternRow[]> {
  const response = await apiClient.get("/onboarding/interns");
  const data = unwrapApiData<{ items?: unknown[]; interns?: unknown[] }>(response.data);
  const rows = data.items ?? data.interns ?? [];
  return rows.map(row => {
    const r = row as Record<string, unknown>;
    const user = r.user as Record<string, unknown> | undefined;
    const employee = r.employee as Record<string, unknown> | undefined;
    const userId =
      r.userId != null
        ? String(r.userId)
        : user?._id != null
          ? String(user._id)
          : undefined;
    const designation = employee?.designation as Record<string, unknown> | undefined;
    const progress = r.progress as { total?: number; done?: number } | undefined;
    const total = progress?.total ?? 0;
    const done = progress?.done ?? 0;
    const progressPercent =
      typeof r.progressPercent === "number"
        ? r.progressPercent
        : total > 0
          ? Math.round((done / total) * 100)
          : undefined;
    return {
      id: String(r._id ?? r.id ?? userId ?? ""),
      userId,
      name: String(user?.name ?? employee?.fullName ?? r.name ?? "Intern"),
      progressPercent,
      status: r.status != null ? String(r.status) : undefined,
      designation: displayRef(designation?.name ?? designation?.title)
    };
  });
}

export async function getMyOnboardingChecklist(): Promise<OnboardingTaskRow[]> {
  const response = await apiClient.get("/onboarding/me/board");
  const data = unwrapApiData<{ tasks?: unknown[] }>(response.data);
  return (data.tasks ?? []).map(mapOnboardingTask);
}

export async function getUserOnboardingBoard(userId: string): Promise<OnboardingBoard> {
  const response = await apiClient.get(`/onboarding/users/${userId}/board`);
  const data = unwrapApiData<Record<string, unknown>>(response.data);
  return mapBoardPayload(data);
}

export async function patchOnboardingTaskStatus(
  taskId: string,
  status: string
): Promise<OnboardingTaskRow> {
  const response = await apiClient.patch(`/onboarding/tasks/${taskId}/status`, { status });
  const data = unwrapApiData<{ task?: unknown }>(response.data);
  return mapOnboardingTask(data.task ?? {});
}

export async function listInternChecklist(userId: string): Promise<OnboardingChecklist> {
  const response = await apiClient.get(`/onboarding/users/${userId}/checklist`);
  const data = unwrapApiData<{
    plan?: Record<string, unknown> | null;
    weeks?: Array<Record<string, unknown>>;
    progress?: { done: number; total: number };
  }>(response.data);

  const weeks = Array.isArray(data.weeks)
    ? data.weeks.map(week => {
        const w = week as Record<string, unknown>;
        const rawTasks = w.tasks;
        return {
          month: typeof w.month === "number" ? w.month : undefined,
          week: typeof w.week === "number" ? w.week : undefined,
          weekTheme: w.weekTheme != null ? String(w.weekTheme) : undefined,
          weekLabel: w.weekLabel != null ? String(w.weekLabel) : undefined,
          phase: w.phase != null ? String(w.phase) : undefined,
          programWeek: typeof w.programWeek === "number" ? w.programWeek : undefined,
          tasks: Array.isArray(rawTasks) ? rawTasks.map(mapOnboardingTask) : []
        };
      })
    : [];

  return {
    plan: data.plan ?? null,
    weeks,
    progress: data.progress
  };
}
