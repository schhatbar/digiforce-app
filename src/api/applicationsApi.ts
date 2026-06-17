import { apiClient } from "./client";
import type { Application } from "@types/domain";
import { unwrapApiData } from "@utils/apiResponse";
import { mapApiApplication } from "@utils/mapApplications";

export interface ApplicationsFilters {
  status?: string;
  jobId?: string;
  candidateId?: string;
}

export interface PaginatedApplicationsResponse {
  data: Application[];
  total: number;
  page: number;
  pageSize: number;
}

export async function listApplications(
  page: number,
  pageSize: number,
  filters: ApplicationsFilters
): Promise<PaginatedApplicationsResponse> {
  const response = await apiClient.get("/applications", {
    params: { page: page + 1, limit: pageSize, ...filters }
  });
  const data = unwrapApiData<{
    applications?: unknown[];
    pagination?: { total?: number; page?: number; limit?: number };
  }>(response.data);
  const applications = (data.applications ?? []).map(row =>
    mapApiApplication(row as Parameters<typeof mapApiApplication>[0])
  );
  return {
    data: applications,
    total: data.pagination?.total ?? applications.length,
    page: (data.pagination?.page ?? page + 1) - 1,
    pageSize: data.pagination?.limit ?? pageSize
  };
}

export async function getApplicationById(id: string): Promise<Application> {
  const response = await apiClient.get(`/applications/${id}`);
  const data = unwrapApiData<{ application?: unknown }>(response.data);
  const raw = data.application ?? response.data;
  return mapApiApplication(raw as Parameters<typeof mapApiApplication>[0]);
}

export async function updateApplicationStatus(
  id: string,
  status: string,
  notes?: string
): Promise<Application> {
  const response = await apiClient.put(`/applications/${id}`, { status, notes });
  const data = unwrapApiData<{ application?: unknown }>(response.data);
  return mapApiApplication(
    (data.application ?? response.data) as Parameters<typeof mapApiApplication>[0]
  );
}
