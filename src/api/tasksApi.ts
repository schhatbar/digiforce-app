import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";
import { customFieldsOf } from "@utils/customFieldFormat";

export interface TaskRow {
  /** The company's own fields (custom fields): { key: value }. Shown read-only. */
  customFields?: Record<string, unknown>;
  id: string;
  title: string;
  status?: string;
  priority?: string;
  dueDate?: string;
  description?: string;
  assigneeNames?: string[];
}

export interface TaskAssigneeOption {
  id: string;
  name: string;
  email?: string;
}

export interface TaskListVisibility {
  scope?: string;
  canViewAll?: boolean;
  actorIsSuperAdmin?: boolean;
  visibleAssignees: TaskAssigneeOption[];
}

export interface TaskListResult {
  tasks: TaskRow[];
  visibility: TaskListVisibility;
}

export type TaskListScope = "team" | "mine" | "all";

export interface TimeLogRow {
  id: string;
  taskId?: string;
  taskTitle?: string;
  minutes?: number;
  loggedAt?: string;
  workDate?: string;
  notes?: string;
  userName?: string;
}

const taskListCache = new Map<string, TaskRow>();

function cacheTasks(tasks: TaskRow[]): void {
  tasks.forEach(task => taskListCache.set(task.id, task));
}

function mapTaskRow(row: unknown): TaskRow {
  const r = row as Record<string, unknown>;
  const assignees = r.assignees as Array<Record<string, unknown>> | undefined;
  return {
    customFields: customFieldsOf(r),
    id: String(r._id ?? r.id),
    title: String(r.title ?? "Task"),
    status: r.status != null ? String(r.status) : undefined,
    priority: r.priority != null ? String(r.priority) : undefined,
    dueDate: r.dueDate != null ? String(r.dueDate) : undefined,
    description: r.description != null ? String(r.description) : undefined,
    assigneeNames: assignees?.map(a => String(a.name ?? a.email ?? "User"))
  };
}

function mapTimeLogRow(row: unknown): TimeLogRow {
  const r = row as Record<string, unknown>;
  const task = r.taskId as Record<string, unknown> | undefined;
  const user = r.userId as Record<string, unknown> | undefined;
  return {
    id: String(r._id ?? r.id),
    taskId: task?._id != null ? String(task._id) : r.taskId != null ? String(r.taskId) : undefined,
    taskTitle: task?.title != null ? String(task.title) : undefined,
    minutes: typeof r.minutes === "number" ? r.minutes : undefined,
    loggedAt: r.createdAt != null ? String(r.createdAt) : undefined,
    workDate: r.workDate != null ? String(r.workDate) : undefined,
    notes: r.note != null ? String(r.note) : r.notes != null ? String(r.notes) : undefined,
    userName: user?.name != null ? String(user.name) : undefined
  };
}

function mapAssigneeOption(row: unknown): TaskAssigneeOption {
  const r = row as Record<string, unknown>;
  return {
    id: String(r._id ?? r.id),
    name: String(r.name ?? r.email ?? "User"),
    email: r.email != null ? String(r.email) : undefined
  };
}

export async function listTaskPeople(): Promise<TaskAssigneeOption[]> {
  const response = await apiClient.get("/users/lookup", {
    params: { excludeSuperadmin: "true" }
  });
  const data = unwrapApiData<{ users?: unknown[] }>(response.data);
  return (data.users ?? [])
    .map(mapAssigneeOption)
    .filter(person => person.id && person.name && !/^super\s*admin$/i.test(person.name.trim()));
}

export async function listTasks(params?: {
  status?: string;
  assignee?: string;
  owner?: string;
  scope?: TaskListScope;
  priority?: string;
  dueDateFrom?: string;
  dueDateTo?: string;
}): Promise<TaskListResult> {
  const response = await apiClient.get("/tasks", { params });
  const data = unwrapApiData<{
    tasks?: unknown[];
    visibility?: {
      scope?: string;
      canViewAll?: boolean;
      actorIsSuperAdmin?: boolean;
      visibleAssignees?: unknown[];
    };
  }>(response.data);
  const tasks = (data.tasks ?? []).map(mapTaskRow);
  cacheTasks(tasks);
  return {
    tasks,
    visibility: {
      scope: data.visibility?.scope,
      canViewAll: data.visibility?.canViewAll,
      actorIsSuperAdmin: data.visibility?.actorIsSuperAdmin,
      visibleAssignees: (data.visibility?.visibleAssignees ?? []).map(mapAssigneeOption)
    }
  };
}

export async function getTask(id: string): Promise<TaskRow | null> {
  const cached = taskListCache.get(id);
  if (cached) return cached;

  const { tasks } = await listTasks();
  return tasks.find(task => task.id === id) ?? null;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  assignees?: string[];
  dueDate?: string;
  priority?: string;
  status?: string;
  labels?: string[];
  storyPoints?: number;
  epic?: string;
}

export async function updateTask(id: string, body: UpdateTaskInput): Promise<TaskRow> {
  const response = await apiClient.patch(`/tasks/${id}`, body);
  const data = unwrapApiData<{ task?: unknown }>(response.data);
  const mapped = mapTaskRow(data.task ?? {});
  cacheTasks([mapped]);
  return mapped;
}

export async function getMyTimeLogReport(params?: {
  from?: string;
  to?: string;
}): Promise<TimeLogRow[]> {
  const response = await apiClient.get("/tasks/time-logs/report", { params });
  const data = unwrapApiData<{ logs?: unknown[]; entries?: unknown[] }>(response.data);
  const rows = data.logs ?? data.entries ?? [];
  return rows.map(mapTimeLogRow);
}

export async function listTaskTimeLogs(taskId: string): Promise<{
  logs: TimeLogRow[];
  totalMinutes: number;
}> {
  const response = await apiClient.get(`/tasks/${taskId}/time-logs`);
  const data = unwrapApiData<{ logs?: unknown[]; totalMinutes?: number }>(response.data);
  const logs = (data.logs ?? []).map(mapTimeLogRow);
  return {
    logs,
    totalMinutes: data.totalMinutes ?? logs.reduce((sum, l) => sum + (l.minutes ?? 0), 0)
  };
}

export interface CreateTaskTimeLogInput {
  workDate: string;
  minutes: number;
  note: string;
}

export async function createTaskTimeLog(
  taskId: string,
  body: CreateTaskTimeLogInput
): Promise<TimeLogRow> {
  const response = await apiClient.post(`/tasks/${taskId}/time-logs`, body);
  const data = unwrapApiData<{ log?: unknown }>(response.data);
  return mapTimeLogRow(data.log ?? {});
}
