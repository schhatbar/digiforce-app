import { apiClient } from "./client";
import type { Application, Comment } from "@types/domain";

export interface ApplicationsFilters {
  query?: string;
  status?: string;
  stage?: string;
  ownerId?: string;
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
  const response = await apiClient.get<PaginatedApplicationsResponse>(
    "/applications",
    { params: { page, pageSize, ...filters } }
  );
  return response.data;
}

export async function getApplicationById(
  id: string
): Promise<Application> {
  const response = await apiClient.get<Application>(`/applications/${id}`);
  return response.data;
}

export async function updateApplicationStage(
  id: string,
  stage: string,
  note?: string
): Promise<Application> {
  const response = await apiClient.patch<Application>(
    `/applications/${id}/stage`,
    { stage, note }
  );
  return response.data;
}

export async function updateApplicationOwner(
  id: string,
  ownerId: string
): Promise<Application> {
  const response = await apiClient.patch<Application>(
    `/applications/${id}/owner`,
    { ownerId }
  );
  return response.data;
}

export async function listComments(
  applicationId: string
): Promise<Comment[]> {
  const response = await apiClient.get<Comment[]>(
    `/applications/${applicationId}/comments`
  );
  return response.data;
}

export async function addComment(
  applicationId: string,
  body: string
): Promise<Comment> {
  const response = await apiClient.post<Comment>(
    `/applications/${applicationId}/comments`,
    { body }
  );
  return response.data;
}

