import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface CredentialPlatform {
  key: string;
  label: string;
}

export interface ClientPlatformCredential {
  id: string;
  platformKey: string;
  platformLabel: string;
  username: string;
  hasPassword: boolean;
  passwordHint?: string;
  url?: string;
  notes?: string;
  status?: string;
  updatedAt?: string;
  lastRevealedAt?: string;
}

export interface ClientCredentialRequest {
  id: string;
  status: string;
  platforms: { key: string; label: string; required?: boolean }[];
  message?: string;
  publicExpiresAt?: string;
  publicUrl?: string;
  createdAt?: string;
  submittedAt?: string;
}

export interface RevealedCredential {
  platformLabel: string;
  username: string;
  password: string;
}

function mapCredential(raw: Record<string, unknown>): ClientPlatformCredential {
  return {
    id: String(raw._id ?? raw.id),
    platformKey: String(raw.platformKey ?? ""),
    platformLabel: String(raw.platformLabel ?? raw.platformKey ?? "Platform"),
    username: String(raw.username ?? ""),
    hasPassword: Boolean(raw.hasPassword),
    passwordHint: raw.passwordHint != null ? String(raw.passwordHint) : undefined,
    url: raw.url != null ? String(raw.url) : undefined,
    notes: raw.notes != null ? String(raw.notes) : undefined,
    status: raw.status != null ? String(raw.status) : undefined,
    updatedAt: raw.updatedAt != null ? String(raw.updatedAt) : undefined,
    lastRevealedAt: raw.lastRevealedAt != null ? String(raw.lastRevealedAt) : undefined
  };
}

function mapRequest(raw: Record<string, unknown>): ClientCredentialRequest {
  const platforms = Array.isArray(raw.platforms)
    ? (raw.platforms as Record<string, unknown>[]).map(p => ({
        key: String(p.key ?? ""),
        label: String(p.label ?? p.key ?? ""),
        required: p.required !== false
      }))
    : [];
  return {
    id: String(raw._id ?? raw.id),
    status: String(raw.status ?? "Open"),
    platforms,
    message: raw.message != null ? String(raw.message) : undefined,
    publicExpiresAt: raw.publicExpiresAt != null ? String(raw.publicExpiresAt) : undefined,
    publicUrl: raw.publicUrl != null ? String(raw.publicUrl) : undefined,
    createdAt: raw.createdAt != null ? String(raw.createdAt) : undefined,
    submittedAt: raw.submittedAt != null ? String(raw.submittedAt) : undefined
  };
}

export async function listCredentialPlatforms(): Promise<CredentialPlatform[]> {
  const response = await apiClient.get("/clients/credential-platforms");
  const data = unwrapApiData<{ platforms?: CredentialPlatform[] }>(response.data);
  return data?.platforms ?? [];
}

export async function listClientCredentials(
  clientId: string
): Promise<ClientPlatformCredential[]> {
  const response = await apiClient.get(`/clients/${clientId}/credentials`);
  const data = unwrapApiData<{ credentials?: Record<string, unknown>[] }>(response.data);
  return (data?.credentials ?? []).map(row => mapCredential(row));
}

export async function createClientCredential(
  clientId: string,
  body: {
    platformKey?: string;
    platformLabel?: string;
    username: string;
    password: string;
    url?: string;
    notes?: string;
  }
): Promise<ClientPlatformCredential> {
  const response = await apiClient.post(`/clients/${clientId}/credentials`, body);
  const data = unwrapApiData<{ credential?: Record<string, unknown> }>(response.data);
  return mapCredential((data?.credential ?? data) as Record<string, unknown>);
}

export async function updateClientCredential(
  clientId: string,
  credId: string,
  body: {
    username?: string;
    password?: string;
    url?: string;
    notes?: string;
    platformLabel?: string;
  }
): Promise<ClientPlatformCredential> {
  const response = await apiClient.patch(`/clients/${clientId}/credentials/${credId}`, body);
  const data = unwrapApiData<{ credential?: Record<string, unknown> }>(response.data);
  return mapCredential((data?.credential ?? data) as Record<string, unknown>);
}

export async function revealClientCredential(
  clientId: string,
  credId: string
): Promise<RevealedCredential> {
  const response = await apiClient.post(`/clients/${clientId}/credentials/${credId}/reveal`);
  const data = unwrapApiData<Record<string, unknown>>(response.data);
  return {
    platformLabel: String(data?.platformLabel ?? ""),
    username: String(data?.username ?? ""),
    password: String(data?.password ?? "")
  };
}

export async function deleteClientCredential(
  clientId: string,
  credId: string
): Promise<void> {
  await apiClient.delete(`/clients/${clientId}/credentials/${credId}`);
}

export async function listClientCredentialRequests(
  clientId: string
): Promise<ClientCredentialRequest[]> {
  const response = await apiClient.get(`/clients/${clientId}/credential-requests`);
  const data = unwrapApiData<{ requests?: Record<string, unknown>[] }>(response.data);
  return (data?.requests ?? []).map(row => mapRequest(row));
}

export async function createClientCredentialRequest(
  clientId: string,
  body: {
    platforms: { key: string; label: string; required?: boolean }[];
    message?: string;
  }
): Promise<ClientCredentialRequest> {
  const response = await apiClient.post(`/clients/${clientId}/credential-requests`, body);
  const data = unwrapApiData<{ request?: Record<string, unknown> }>(response.data);
  return mapRequest((data?.request ?? data) as Record<string, unknown>);
}

export async function cancelClientCredentialRequest(
  clientId: string,
  reqId: string
): Promise<void> {
  await apiClient.post(`/clients/${clientId}/credential-requests/${reqId}/cancel`);
}

export async function regenerateClientCredentialRequestLink(
  clientId: string,
  reqId: string
): Promise<ClientCredentialRequest> {
  const response = await apiClient.post(
    `/clients/${clientId}/credential-requests/${reqId}/regenerate-link`
  );
  const data = unwrapApiData<{ request?: Record<string, unknown> }>(response.data);
  return mapRequest((data?.request ?? data) as Record<string, unknown>);
}
