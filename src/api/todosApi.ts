import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface DailyTodoRow {
  id: string;
  title: string;
  status?: string;
  priority?: string;
  description?: string;
}

export async function listDailyTodos(date?: string): Promise<DailyTodoRow[]> {
  const response = await apiClient.get("/todos/daily", { params: { date } });
  const data = unwrapApiData<{ todos?: unknown[] }>(response.data);
  return (data.todos ?? []).map(row => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r._id ?? r.id),
      title: String(r.title ?? "Todo"),
      status: r.status != null ? String(r.status) : undefined,
      priority: r.priority != null ? String(r.priority) : undefined,
      description: r.description != null ? String(r.description) : undefined
    };
  });
}

export async function updateTodoStatus(id: string, status: string): Promise<void> {
  await apiClient.patch(`/todos/${id}/status`, { status });
}

export interface CreateDailyManualTodoInput {
  title: string;
  date?: string;
  priority?: string;
  description?: string;
  dueDate?: string;
}

export async function createDailyManualTodo(
  body: CreateDailyManualTodoInput
): Promise<DailyTodoRow> {
  const response = await apiClient.post("/todos/daily/manual", body);
  const data = unwrapApiData<{ todo?: Record<string, unknown> }>(response.data);
  const r = data.todo ?? {};
  return {
    id: String(r._id ?? r.id),
    title: String(r.title ?? body.title),
    status: r.status != null ? String(r.status) : undefined,
    priority: r.priority != null ? String(r.priority) : body.priority,
    description:
      r.description != null ? String(r.description) : body.description
  };
}
