import axios, { AxiosError } from "axios";
import { getApiBaseUrl } from "@config/env";
import { getAuthToken } from "@utils/tokenStorage";
import { sanitizeBookingBlockMessage } from "@utils/bookingBlockToast";
import { logApiError } from "@utils/errorLogger";

export const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 15000
});

apiClient.interceptors.request.use(async config => {
  // Resolve on each request so Metro reload after .env changes picks up the URL.
  // eslint-disable-next-line no-param-reassign
  config.baseURL = getApiBaseUrl();

  const token = await getAuthToken();
  if (token && config.headers) {
    // eslint-disable-next-line no-param-reassign
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.headers) {
    // eslint-disable-next-line no-param-reassign
    config.headers["X-DigiForce-Client"] = "mobile";
  }
  return config;
});

apiClient.interceptors.response.use(
  response => response,
  error => {
    logApiError(error);
    return Promise.reject(error);
  }
);

export async function getStoredToken(): Promise<string | null> {
  return getAuthToken();
}

export async function setStoredToken(token: string | null): Promise<void> {
  const { setAuthToken } = await import("@utils/tokenStorage");
  await setAuthToken(token);
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{ message?: string }>;

    if (!axiosError.response) {
      const apiUrl = getApiBaseUrl();
      if (axiosError.code === "ECONNABORTED") {
        return `Request timed out. Check that the API is reachable at ${apiUrl}.`;
      }
      return `Cannot reach the server (${apiUrl}). Check your network connection and API URL.`;
    }

    const status = axiosError.response.status;
    const message = axiosError.response.data?.message;
    if (status === 401) {
      return message || "Session expired. Please sign in again.";
    }
    if (status === 403) {
      return (
        message ||
        "You do not have permission to view sales leads. Ask an admin to grant sales.leads.view or sales.leads.manage on your role."
      );
    }
    if (message) {
      return sanitizeBookingBlockMessage(message);
    }
  }

  if (error instanceof Error && error.message) {
    return sanitizeBookingBlockMessage(error.message);
  }

  return fallback;
}
