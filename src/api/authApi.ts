import { apiClient, setStoredToken } from "./client";
import type { User } from "@types/domain";
import { mapApiUser } from "@utils/mapUser";
import { unwrapApiData } from "@utils/apiResponse";

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

interface LoginApiPayload {
  token: string;
  user: {
    id?: string;
    _id?: string;
    name: string;
    email: string;
    role: string;
    roles?: Array<{ id?: string; _id?: string; name?: string; code?: string; isActive?: boolean }>;
    avatarUrl?: string | null;
    permissions?: string[];
  };
}

interface ProfileApiPayload {
  user: {
    _id?: string;
    id?: string;
    name: string;
    email: string;
    role: string;
    roles?: Array<{ id?: string; _id?: string; name?: string; code?: string; isActive?: boolean }>;
    avatarUrl?: string | null;
    permissions?: string[];
  };
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function login(payload: LoginRequest): Promise<LoginResponse> {
  const email = normalizeEmail(payload.email);
  const password = payload.password;

  const response = await apiClient.post("/auth/login", { email, password });

  const data = unwrapApiData<LoginApiPayload>(response.data);
  await setStoredToken(data.token);

  return {
    token: data.token,
    user: mapApiUser(data.user)
  };
}

export async function logout(): Promise<void> {
  await setStoredToken(null);
}

export async function getCurrentUser(): Promise<User> {
  const response = await apiClient.get("/users/me");
  const data = unwrapApiData<ProfileApiPayload>(response.data);
  return mapApiUser(data.user);
}
