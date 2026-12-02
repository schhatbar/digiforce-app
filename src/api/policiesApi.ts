import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface PolicyDepartment {
  id: string;
  name: string;
}

export interface PolicyListItem {
  id: string;
  title: string;
  fileName: string;
  createdAt?: string;
  audience?: "all" | "departments";
  departments?: PolicyDepartment[];
}

export async function fetchPolicies(q?: string): Promise<PolicyListItem[]> {
  const res = await apiClient.get("/policies", {
    params: q ? { q } : undefined
  });
  const data = unwrapApiData<{ policies?: PolicyListItem[] }>(res.data);
  return Array.isArray(data?.policies) ? data.policies : [];
}

export async function fetchPolicyDownloadUrl(id: string): Promise<string> {
  const res = await apiClient.get(`/policies/${id}/download`);
  const data = unwrapApiData<{ url?: string }>(res.data);
  const url = String(data?.url || "").trim();
  if (!url) {
    throw new Error("Could not open this policy.");
  }
  return url;
}
