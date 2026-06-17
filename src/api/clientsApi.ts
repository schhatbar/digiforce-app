import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

export interface Client {
  id: string;
  companyName: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  status?: string;
  serviceType?: string;
}

export interface ClientsListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}

function mapClient(raw: Record<string, unknown>): Client {
  const id = raw._id ?? raw.id;
  return {
    id: String(id),
    companyName: String(raw.companyName ?? "Client"),
    contactPerson: raw.contactPerson != null ? String(raw.contactPerson) : undefined,
    email: raw.email != null ? String(raw.email) : undefined,
    phone: raw.phone != null ? String(raw.phone) : undefined,
    status: raw.status != null ? String(raw.status) : undefined,
    serviceType: raw.serviceType != null ? String(raw.serviceType) : undefined
  };
}

export async function listClients(params?: ClientsListParams): Promise<{
  clients: Client[];
  total: number;
}> {
  const response = await apiClient.get("/clients", { params });
  const data = unwrapApiData<{
    clients?: unknown[];
    pagination?: { total?: number };
  }>(response.data);
  const clients = (data.clients ?? []).map(row => mapClient(row as Record<string, unknown>));
  return { clients, total: data.pagination?.total ?? clients.length };
}

export async function getClient(id: string): Promise<Client & { feedbackCount?: number }> {
  const response = await apiClient.get(`/clients/${id}`);
  const data = unwrapApiData<{ client: Record<string, unknown>; feedbackCount?: number }>(
    response.data
  );
  return { ...mapClient(data.client), feedbackCount: data.feedbackCount };
}

export interface CreateClientInput {
  companyName: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  serviceType?: string;
  status?: string;
}

export async function createClient(body: CreateClientInput): Promise<Client> {
  const response = await apiClient.post("/clients", body);
  const data = unwrapApiData<{ client: Record<string, unknown> }>(response.data);
  return mapClient(data.client);
}

export async function updateClient(id: string, body: Partial<CreateClientInput>): Promise<Client> {
  const response = await apiClient.put(`/clients/${id}`, body);
  const data = unwrapApiData<{ client: Record<string, unknown> }>(response.data);
  return mapClient(data.client);
}
