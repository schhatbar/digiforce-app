/**
 * Resolve the client-facing proposal share URL (`…/p/{token}`).
 * Prefer latest delivery viewUrl so we never invent a stale token.
 */

export type ProposalShareSource = {
  publicViewUrl?: string | null;
  deliveries?: Array<{ viewUrl?: string | null; status?: string; sentAt?: string | null; createdAt?: string | null }>;
};

export function pickLatestDeliveryViewUrl(
  deliveries?: ProposalShareSource["deliveries"]
): string {
  const list = Array.isArray(deliveries) ? deliveries : [];
  const withUrl = list
    .filter(d => d?.viewUrl)
    .sort((a, b) => {
      const aSent = a.status === "sent" ? 1 : 0;
      const bSent = b.status === "sent" ? 1 : 0;
      if (bSent !== aSent) return bSent - aSent;
      return (
        new Date(b.sentAt || b.createdAt || 0).getTime() -
        new Date(a.sentAt || a.createdAt || 0).getTime()
      );
    });
  return String(withUrl[0]?.viewUrl || "").trim();
}

export function resolveProposalShareUrl(proposal?: ProposalShareSource | null): string {
  const explicit = String(proposal?.publicViewUrl || "").trim();
  if (explicit) return explicit;
  return pickLatestDeliveryViewUrl(proposal?.deliveries);
}
