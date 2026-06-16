import { apiClient } from "./client";
import type { User, Tag as TagType } from "@types/domain";
import type { ApplicationStage } from "@types/domain";

export async function listStages(): Promise<ApplicationStage[]> {
  const response = await apiClient.get<ApplicationStage[]>("/meta/stages");
  return response.data ?? [];
}

export async function listTags(): Promise<TagType[]> {
  const response = await apiClient.get<TagType[]>("/meta/tags");
  return response.data ?? [];
}

export async function listTeamMembers(): Promise<User[]> {
  const response = await apiClient.get<User[]>("/meta/team");
  return response.data ?? [];
}
