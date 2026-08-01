export const CLIENT_SERVICE_BILLING_FREQUENCIES = [
  "Monthly",
  "Quarterly",
  "Half-Yearly",
  "Yearly"
] as const;

export type ClientServiceBillingFrequency =
  (typeof CLIENT_SERVICE_BILLING_FREQUENCIES)[number];

export const DEFAULT_CLIENT_SERVICE_BILLING_FREQUENCY: ClientServiceBillingFrequency =
  "Monthly";

export function getBillingFrequencyMonthMultiplier(frequency?: string | null): number {
  switch (String(frequency || DEFAULT_CLIENT_SERVICE_BILLING_FREQUENCY).trim()) {
    case "Quarterly":
      return 3;
    case "Half-Yearly":
      return 6;
    case "Yearly":
      return 12;
    case "Monthly":
    default:
      return 1;
  }
}

export function normalizeClientBillingFrequency(
  value?: string | null
): ClientServiceBillingFrequency {
  const v = String(value || "").trim();
  return (CLIENT_SERVICE_BILLING_FREQUENCIES as readonly string[]).includes(v)
    ? (v as ClientServiceBillingFrequency)
    : DEFAULT_CLIENT_SERVICE_BILLING_FREQUENCY;
}
