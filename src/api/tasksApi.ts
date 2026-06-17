import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface TaskRow {
  id: string;
  title: string;
  status?: string;
  priority?: string;
  dueDate?: string;
}

export interface TimeLogRow {
  id: string;
  taskTitle?: string;
  minutes?: number;
  loggedAt?: string;
  notes?: string;
}

export async function listTasks(params?: {
  status?: string;
  assignee?: string;
}): Promise<TaskRow[]> {
  const response = await apiClient.get("/tasks", { params });
  const data = unwrapApiData<{ tasks?: unknown[] }>(response.data);
  return (data.tasks ?? []).map(row => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r._id ?? r.id),
      title: String(r.title ?? "Task"),
      status: r.status != null ? String(r.status) : undefined,
      priority: r.priority != null ? String(r.priority) : undefined,
      dueDate: r.dueDate != null ? String(r.dueDate) : undefined
    };
  });
}

export async function getMyTimeLogReport(params?: {
  from?: string;
  to?: string;
}): Promise<TimeLogRow[]> {
  const response = await apiClient.get("/tasks/time-logs/report", { params });
  const data = unwrapApiData<{ logs?: unknown[]; entries?: unknown[] }>(response.data);
  const rows = data.logs ?? data.entries ?? [];
  return rows.map(row => {
    const r = row as Record<string, unknown>;
    const task = r.taskId as Record<string, unknown> | undefined;
    return {
      id: String(r._id ?? r.id),
      taskTitle: task?.title != null ? String(task.title) : undefined,
      minutes: typeof r.minutes === "number" ? r.minutes : undefined,
      loggedAt: r.loggedAt != null ? String(r.loggedAt) : undefined,
      notes: r.notes != null ? String(r.notes) : undefined
    };
  });
}
