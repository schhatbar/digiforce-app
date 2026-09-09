export const CARD_BRAND = "#00c953";
export const CARD_WEBSITE_DEFAULT = "www.digitological.com";
export const CARD_COMPANY_PHONE_DEFAULT = "+91 77779 14339";

export function displayWebsite(url?: string | null): string {
  const raw = String(url || CARD_WEBSITE_DEFAULT).trim();
  return raw.replace(/^https?:\/\//i, "").replace(/\/$/, "") || CARD_WEBSITE_DEFAULT;
}

export function displayCompanyPhone(value?: string | null): string {
  const s = String(value || "").trim();
  return s || CARD_COMPANY_PHONE_DEFAULT;
}

export function displayCardCompanyName(name?: string | null): string {
  const s = String(name || "").trim();
  if (!s || /^digiforce$/i.test(s)) return "Digitological";
  return s;
}

export function isPresentCardValue(value?: string | null): boolean {
  const s = String(value ?? "").trim();
  return Boolean(s) && s !== "—" && s !== "-";
}

export function formatCardDate(value?: string | Date | null): string {
  if (!value) return "";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function addYears(value: string | Date | null | undefined, years: number): Date | null {
  if (!value) return null;
  const d = value instanceof Date ? new Date(value) : new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  d.setFullYear(d.getFullYear() + years);
  return d;
}

export function qrImageUrl(text?: string | null): string | null {
  const value = String(text || "").trim();
  if (!value) return null;
  return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(value)}`;
}
