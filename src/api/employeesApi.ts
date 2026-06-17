import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface EmployeeRow {
  id: string;
  name: string;
  email?: string;
  designation?: string;
  department?: string;
  status?: string;
}

export async function listEmployees(params?: { search?: string }): Promise<EmployeeRow[]> {
  const response = await apiClient.get("/employees", { params });
  const data = unwrapApiData<{ employees?: unknown[] }>(response.data);
  return (data.employees ?? []).map(row => {
    const r = row as Record<string, unknown>;
    const user = r.userId as Record<string, unknown> | undefined;
    const designation = r.designationId as Record<string, unknown> | undefined;
    return {
      id: String(r._id ?? r.id),
      name: String(user?.name ?? r.name ?? "Employee"),
      email: user?.email != null ? String(user.email) : undefined,
      designation: designation?.title != null ? String(designation.title) : undefined,
      department: r.department != null ? String(r.department) : undefined,
      status: r.status != null ? String(r.status) : undefined
    };
  });
}

export async function getEmployee(id: string): Promise<EmployeeRow> {
  const response = await apiClient.get(`/employees/${id}`);
  const data = unwrapApiData<{ employee?: Record<string, unknown> }>(response.data);
  const r = data.employee ?? (unwrapApiData<Record<string, unknown>>(response.data) as Record<string, unknown>);
  const user = r.userId as Record<string, unknown> | undefined;
  const designation = r.designationId as Record<string, unknown> | undefined;
  return {
    id: String(r._id ?? r.id),
    name: String(user?.name ?? r.name ?? "Employee"),
    email: user?.email != null ? String(user.email) : undefined,
    designation: designation?.title != null ? String(designation.title) : undefined,
    department: r.department != null ? String(r.department) : undefined,
    status: r.status != null ? String(r.status) : undefined
  };
}

export interface DesignationNode {
  id: string;
  title: string;
  children?: DesignationNode[];
}

export async function getDesignationTree(): Promise<DesignationNode[]> {
  const response = await apiClient.get("/employees/hierarchy/tree");
  const data = unwrapApiData<{ tree?: unknown[]; nodes?: unknown[] }>(response.data);
  const rows = data.tree ?? data.nodes ?? [];

  function mapNode(raw: unknown): DesignationNode {
    const r = raw as Record<string, unknown>;
    const children = Array.isArray(r.children)
      ? r.children.map(mapNode)
      : undefined;
    return {
      id: String(r._id ?? r.id),
      title: String(r.title ?? r.name ?? "Role"),
      children
    };
  }

  return rows.map(mapNode);
}
