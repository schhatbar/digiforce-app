import type { SalesLead } from "@types/domain";

/** City stored on lead.location (legacy field name). */
export function getLeadCity(lead: SalesLead | null | undefined): string | null {
  const city = lead?.location?.trim();
  return city ? city : null;
}

export function leadMatchesCityFilter(
  lead: SalesLead,
  cityFilter: string | null | undefined
): boolean {
  const query = cityFilter?.trim();
  if (!query) return true;
  const city = getLeadCity(lead);
  if (!city) return false;
  return city.toLowerCase().includes(query.toLowerCase());
}
