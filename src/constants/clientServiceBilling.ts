export const ONE_TIME_BILLING_FREQUENCY = "One time";

export const CLIENT_SERVICE_BILLING_FREQUENCIES = [
  "Monthly",
  "Quarterly",
  "Half-Yearly",
  "Yearly",
  ONE_TIME_BILLING_FREQUENCY
] as const;

export type ClientServiceBillingFrequency =
  (typeof CLIENT_SERVICE_BILLING_FREQUENCIES)[number];

export const DEFAULT_CLIENT_SERVICE_BILLING_FREQUENCY: ClientServiceBillingFrequency =
  "Monthly";

/** Units where invoice cadence (Monthly / Quarterly / …) can apply. */
export const FREQUENCY_PRICING_UNITS = ["month", "custom_quote"] as const;

function normalizePricingUnit(unit?: string | null): string {
  return String(unit || "")
    .trim()
    .toLowerCase()
    .replace(/[-\s]+/g, "_");
}

export function isOneTimePricingUnit(unit?: string | null): boolean {
  const v = normalizePricingUnit(unit);
  return v === "one_time" || v === "onetime" || v === "once";
}

/** Per reel / post / blog / campaign and One time — cadence does not apply. */
export function pricingUnitUsesBillingFrequency(unit?: string | null): boolean {
  const v = normalizePricingUnit(unit);
  if (!v) return true;
  return (FREQUENCY_PRICING_UNITS as readonly string[]).includes(v);
}

export function isOneTimeBillingFrequency(frequency?: string | null): boolean {
  const v = String(frequency || "")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ");
  return v === "one time" || v === "onetime" || v === "once" || v === "no frequency";
}

export function billingFrequencyApplies({
  pricingUnit,
  billingFrequency
}: {
  pricingUnit?: string | null;
  billingFrequency?: string | null;
} = {}): boolean {
  if (!pricingUnitUsesBillingFrequency(pricingUnit)) return false;
  if (isOneTimeBillingFrequency(billingFrequency)) return false;
  return true;
}

export function getBillingFrequencyMonthMultiplier(frequency?: string | null): number {
  if (isOneTimeBillingFrequency(frequency)) return 1;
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

export function getEffectiveBillingFrequencyMonthMultiplier({
  pricingUnit,
  billingFrequency
}: {
  pricingUnit?: string | null;
  billingFrequency?: string | null;
} = {}): number {
  if (!billingFrequencyApplies({ pricingUnit, billingFrequency })) return 1;
  return getBillingFrequencyMonthMultiplier(billingFrequency);
}

export function normalizeClientBillingFrequency(
  value?: string | null
): ClientServiceBillingFrequency {
  const v = String(value || "").trim();
  if (isOneTimeBillingFrequency(v)) return ONE_TIME_BILLING_FREQUENCY;
  return (CLIENT_SERVICE_BILLING_FREQUENCIES as readonly string[]).includes(v)
    ? (v as ClientServiceBillingFrequency)
    : DEFAULT_CLIENT_SERVICE_BILLING_FREQUENCY;
}

export function visibleBillingFrequency(
  frequency?: string | null,
  pricingUnit?: string | null
): string {
  if (!billingFrequencyApplies({ pricingUnit, billingFrequency: frequency })) return "";
  return normalizeClientBillingFrequency(frequency);
}

export function billingFrequencyForPricingUnit(
  pricingUnit?: string | null,
  currentFrequency?: string | null
): ClientServiceBillingFrequency {
  if (!pricingUnitUsesBillingFrequency(pricingUnit)) return ONE_TIME_BILLING_FREQUENCY;
  return normalizeClientBillingFrequency(currentFrequency);
}

export function resolveFrequencyWhenUnitChanges(
  previousUnit?: string | null,
  nextUnit?: string | null,
  currentFrequency?: string | null
): ClientServiceBillingFrequency {
  if (!pricingUnitUsesBillingFrequency(nextUnit)) return ONE_TIME_BILLING_FREQUENCY;
  if (!pricingUnitUsesBillingFrequency(previousUnit)) {
    return DEFAULT_CLIENT_SERVICE_BILLING_FREQUENCY;
  }
  return normalizeClientBillingFrequency(currentFrequency);
}

export function billingFrequencyOptionLabel(frequency?: string | null): string {
  if (isOneTimeBillingFrequency(frequency)) return "No frequency";
  return (
    String(frequency || DEFAULT_CLIENT_SERVICE_BILLING_FREQUENCY).trim() ||
    DEFAULT_CLIENT_SERVICE_BILLING_FREQUENCY
  );
}
