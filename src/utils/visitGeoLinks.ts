/**
 * Maps + share helpers for meeting visit coordinates (DigiForce).
 */

type VisitNameFields = {
  client?: { companyName?: string } | null;
  lead?: { companyName?: string } | null;
  partyName?: string;
};

/** Client / company name for map pins — never an id. */
export function visitMapLabel(visit?: VisitNameFields | null): string {
  const client = String(visit?.client?.companyName ?? "").trim();
  if (client) return client;
  const party = String(visit?.partyName ?? "").trim();
  if (party) return party;
  const lead = String(visit?.lead?.companyName ?? "").trim();
  if (lead) return lead;
  return "";
}

export function resolveVisitMeetingPoint(visit: {
  startLatitude?: number | null;
  startLongitude?: number | null;
  endLatitude?: number | null;
  endLongitude?: number | null;
  startAddress?: string;
  endAddress?: string;
  client?: { companyName?: string } | null;
  lead?: { companyName?: string } | null;
  partyName?: string;
} | null | undefined) {
  const label = visitMapLabel(visit);
  const startLat = visit?.startLatitude;
  const startLng = visit?.startLongitude;
  if (
    startLat != null &&
    startLng != null &&
    Number.isFinite(Number(startLat)) &&
    Number.isFinite(Number(startLng))
  ) {
    return {
      latitude: Number(startLat),
      longitude: Number(startLng),
      label,
      address: visit?.startAddress || ""
    };
  }
  const endLat = visit?.endLatitude;
  const endLng = visit?.endLongitude;
  if (
    endLat != null &&
    endLng != null &&
    Number.isFinite(Number(endLat)) &&
    Number.isFinite(Number(endLng))
  ) {
    return {
      latitude: Number(endLat),
      longitude: Number(endLng),
      label,
      address: visit?.endAddress || ""
    };
  }
  return null;
}

export function formatLatLng(
  point: { latitude: number; longitude: number } | null | undefined,
  digits = 6
) {
  if (!point) return "";
  return `${Number(point.latitude).toFixed(digits)}, ${Number(point.longitude).toFixed(digits)}`;
}

function mapsQuery(
  point: { latitude: number; longitude: number; label?: string } | null | undefined
) {
  if (!point) return "";
  const coords = `${point.latitude},${point.longitude}`;
  const name = String(point.label || "").trim();
  return name ? `${coords} (${name})` : coords;
}

export function buildMapsViewUrl(
  point: { latitude: number; longitude: number; label?: string } | null | undefined
) {
  const q = mapsQuery(point);
  if (!q) return "";
  return `https://www.google.com/maps?q=${encodeURIComponent(q)}`;
}

export function buildMapsDirectionsUrl(
  point: { latitude: number; longitude: number } | null | undefined
) {
  if (!point) return "";
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${point.latitude},${point.longitude}`
  )}`;
}
