import type { ProposalPackageLine } from "@api/proposalsApi";
import { hasSavedProposalPackageContent } from "@utils/proposalPackageLines";

export const PROPOSAL_PACKAGES_REQUIRED_MESSAGE =
  "Add at least one package or service before sending the proposal.";

export { hasSavedProposalPackageContent };

/** Matches web `buildProposalEmailSubject` — used for send preview copy only. */
export function buildProposalEmailSubject(
  companyName: string,
  salesPersonName?: string
): string {
  const company = String(companyName ?? "").trim() || "your company";
  const person = String(salesPersonName ?? "").trim();
  if (person) return `Proposal from ${company} — ${person}`;
  return `Proposal from ${company}`;
}

export function buildPublicProposalAcceptUrl(viewLink: string): string {
  const raw = String(viewLink ?? "").trim();
  if (!raw) return "";
  try {
    const url = new URL(raw);
    url.searchParams.set("action", "accept");
    return url.toString();
  } catch {
    const sep = raw.includes("?") ? "&" : "?";
    return `${raw}${sep}action=accept`;
  }
}

export function describeProposalEmailDelivery(options: {
  companyName: string;
  salesPersonName?: string;
  proposalPublicBaseUrl?: string;
}): {
  subject: string;
  bullets: string[];
} {
  const base = String(options.proposalPublicBaseUrl ?? "").trim().replace(/\/$/, "");
  const publicPath = base ? `${base}/p/…` : "/p/…";
  const acceptPath = base ? `${base}/p/…?action=accept` : "/p/…?action=accept";

  return {
    subject: buildProposalEmailSubject(options.companyName, options.salesPersonName),
    bullets: [
      "Full A4 proposal document (same as portal preview, PDF attachment, and public link)",
      "Greeting plus View & respond online and Accept proposal buttons",
      `Public review link: ${publicPath}`,
      `Direct accept link: ${acceptPath}`,
      "Master terms, payment notes, and selected packages from the saved proposal"
    ]
  };
}

export function proposalReadyToSend(packageLines: ProposalPackageLine[] | undefined | null): boolean {
  return hasSavedProposalPackageContent(packageLines);
}
