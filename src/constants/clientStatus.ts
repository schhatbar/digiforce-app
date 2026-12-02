/** Matches backend `CLIENT_STATUSES` on Client model. */
export const CLIENT_STATUSES = ["Draft", "Active", "Inactive", "On Hold"] as const;

export type ClientStatus = (typeof CLIENT_STATUSES)[number];

export const CLIENT_STATUS_OPTIONS = CLIENT_STATUSES.map(status => ({
  value: status,
  label: status
}));

export function isClientStatus(value: string | null | undefined): value is ClientStatus {
  return CLIENT_STATUSES.includes(String(value || "") as ClientStatus);
}
