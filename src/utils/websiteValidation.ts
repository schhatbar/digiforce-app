export function normalizeCompanyWebsite(value: string | null | undefined): string | null {
  if (value == null) return null;
  const raw = String(value).trim();
  if (!raw) return null;
  let url = raw;
  if (!/^https?:\/\//i.test(url)) {
    url = `https://${url}`;
  }
  try {
    const parsed = new URL(url);
    if (!["http:", "https:"].includes(parsed.protocol)) return null;
    const host = parsed.hostname.toLowerCase();
    if (!host || host === "localhost" || !isValidDomainHost(host)) return null;
    const path = parsed.pathname && parsed.pathname !== "/" ? parsed.pathname : "";
    return `${host}${path}${parsed.search || ""}`;
  } catch {
    return null;
  }
}

function isValidDomainHost(host: string): boolean {
  if (!host || host.length > 253) return false;
  if (host.includes("..")) return false;
  const labels = host.split(".");
  if (labels.length < 2) return false;
  const tld = labels[labels.length - 1];
  if (!/^[a-z]{2,63}$/i.test(tld)) return false;
  return labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label));
}

export function isValidCompanyWebsite(value: string | null | undefined): boolean {
  if (value == null || String(value).trim() === "") return true;
  return normalizeCompanyWebsite(value) != null;
}

export function getCompanyWebsiteError(value: string | null | undefined): string | null {
  if (value == null || String(value).trim() === "") return null;
  return isValidCompanyWebsite(value) ? null : "Enter a valid company website domain (e.g. example.com)";
}
