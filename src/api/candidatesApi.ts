import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";
import { customFieldsOf } from "@utils/customFieldFormat";

export interface CandidateRow {
  /** The company's own fields (custom fields): { key: value }. Shown read-only. */
  customFields?: Record<string, unknown>;
  id: string;
  name: string;
  email?: string;
  phone?: string;
  location?: string;
  yearsOfExperience?: number;
  status?: string;
}

export async function listCandidates(params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}): Promise<CandidateRow[]> {
  const response = await apiClient.get("/candidates", { params });
  const data = unwrapApiData<{ candidates?: unknown[] }>(response.data);
  return (data.candidates ?? []).map(row => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r._id ?? r.id),
      name: String(r.name ?? "Candidate"),
      email: r.email != null ? String(r.email) : undefined,
      phone: r.phone != null ? String(r.phone) : undefined,
      location: r.location != null ? String(r.location) : undefined,
      yearsOfExperience:
        typeof r.yearsOfExperience === "number" ? r.yearsOfExperience : undefined,
      status: r.status != null ? String(r.status) : undefined
    };
  });
}

export async function getCandidate(id: string): Promise<CandidateRow> {
  const response = await apiClient.get(`/candidates/${id}`);
  const data = unwrapApiData<{ candidate?: Record<string, unknown> }>(response.data);
  const r = data.candidate ?? (unwrapApiData<Record<string, unknown>>(response.data) as Record<string, unknown>);
  return {
    customFields: customFieldsOf(r),
    id: String(r._id ?? r.id),
    name: String(r.name ?? "Candidate"),
    email: r.email != null ? String(r.email) : undefined,
    phone: r.phone != null ? String(r.phone) : undefined,
    location: r.location != null ? String(r.location) : undefined,
    yearsOfExperience:
      typeof r.yearsOfExperience === "number" ? r.yearsOfExperience : undefined,
    status: r.status != null ? String(r.status) : undefined
  };
}
