import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

/** Same routes as the web Payment links tab (permission clients.paymentLinks.manage). */

export type PaymentLinkStatus = "active" | "revoked" | "expired" | string;

export interface EmailDelivery {
  sent: boolean;
  to: string;
  error?: string;
}

export interface ClientPaymentLink {
  id: string;
  proposalId: string | null;
  standalone: boolean;
  installmentIndex: number | null;
  amount: number;
  purposeLabel: string;
  status: PaymentLinkStatus;
  expiresAt?: string;
  createdAt?: string;
  createdByName?: string;
  emailedTo?: string;
  emailedAt?: string;
  email?: string;
  paid: boolean;
  paidAt?: string;
  /** Only on create and resend. */
  publicUrl?: string;
  emailDelivery?: EmailDelivery;
  /** Resend gave an older link a new address. */
  renewed?: boolean;
}

export interface PaymentScheduleRow {
  index: number;
  label: string;
  dayLabel: string;
  amount: number;
}

export interface PaymentLinkProposalOption {
  id: string;
  proposalCode: string;
  version: number;
  total: number;
  paymentMode: string;
  companyName: string;
  paymentSchedule: PaymentScheduleRow[];
}

export interface CreatePaymentLinkBody {
  proposalId?: string;
  installmentIndex?: number;
  amount?: number;
  purposeLabel?: string;
  sendEmail?: boolean;
  emailTo?: string;
}

const str = (v: unknown): string | undefined => (v != null && v !== "" ? String(v) : undefined);

export function mapPaymentLink(raw: Record<string, unknown>): ClientPaymentLink {
  const createdBy = raw.createdBy as Record<string, unknown> | null | undefined;
  const delivery = raw.emailDelivery as Record<string, unknown> | null | undefined;
  return {
    id: String(raw.id ?? raw._id ?? ""),
    proposalId: raw.proposalId ? String(raw.proposalId) : null,
    standalone: raw.standalone != null ? Boolean(raw.standalone) : !raw.proposalId,
    installmentIndex:
      raw.installmentIndex != null && raw.installmentIndex !== "" ? Number(raw.installmentIndex) : null,
    amount: Number(raw.amount) || 0,
    purposeLabel: String(raw.purposeLabel ?? ""),
    status: String(raw.status ?? "active"),
    expiresAt: str(raw.expiresAt),
    createdAt: str(raw.createdAt),
    createdByName: createdBy && typeof createdBy === "object" ? str(createdBy.name) : undefined,
    emailedTo: str(raw.emailedTo),
    emailedAt: str(raw.emailedAt),
    email: str(raw.email),
    paid: Boolean(raw.paid),
    paidAt: str(raw.paidAt),
    publicUrl: str(raw.publicUrl),
    emailDelivery: delivery
      ? { sent: Boolean(delivery.sent), to: String(delivery.to ?? ""), error: str(delivery.error) }
      : undefined,
    renewed: raw.renewed != null ? Boolean(raw.renewed) : undefined
  };
}

function mapProposal(raw: Record<string, unknown>): PaymentLinkProposalOption {
  const schedule = Array.isArray(raw.paymentSchedule) ? (raw.paymentSchedule as Record<string, unknown>[]) : [];
  return {
    id: String(raw.id ?? raw._id ?? ""),
    proposalCode: String(raw.proposalCode ?? ""),
    version: Number(raw.version) || 1,
    total: Number(raw.total) || 0,
    paymentMode: String(raw.paymentMode ?? "full"),
    companyName: String(raw.companyName ?? ""),
    paymentSchedule: schedule.map((row, i) => ({
      index: row.index != null ? Number(row.index) : i,
      label: String(row.label ?? `Payment ${i + 1}`),
      dayLabel: String(row.dayLabel ?? ""),
      amount: Number(row.amount) || 0
    }))
  };
}

export async function listClientPaymentLinks(clientId: string): Promise<ClientPaymentLink[]> {
  const response = await apiClient.get(`/clients/${clientId}/payment-links`);
  const data = unwrapApiData<{ links?: Record<string, unknown>[] }>(response.data);
  return (data?.links ?? []).map(mapPaymentLink);
}

export async function listClientPaymentLinkProposals(
  clientId: string
): Promise<PaymentLinkProposalOption[]> {
  const response = await apiClient.get(`/clients/${clientId}/payment-links/options`);
  const data = unwrapApiData<{ proposals?: Record<string, unknown>[] }>(response.data);
  return (data?.proposals ?? []).map(mapProposal);
}

export async function createClientPaymentLink(
  clientId: string,
  body: CreatePaymentLinkBody
): Promise<ClientPaymentLink> {
  const response = await apiClient.post(`/clients/${clientId}/payment-links`, body);
  const data = unwrapApiData<{ link?: Record<string, unknown> }>(response.data);
  return mapPaymentLink((data?.link ?? {}) as Record<string, unknown>);
}

export async function resendClientPaymentLink(
  clientId: string,
  linkId: string,
  emailTo?: string
): Promise<ClientPaymentLink> {
  const response = await apiClient.post(
    `/clients/${clientId}/payment-links/${linkId}/resend`,
    emailTo ? { emailTo } : {}
  );
  const data = unwrapApiData<{ link?: Record<string, unknown> }>(response.data);
  return mapPaymentLink((data?.link ?? {}) as Record<string, unknown>);
}

export async function revokeClientPaymentLink(clientId: string, linkId: string): Promise<ClientPaymentLink> {
  const response = await apiClient.post(`/clients/${clientId}/payment-links/${linkId}/revoke`);
  const data = unwrapApiData<{ link?: Record<string, unknown> }>(response.data);
  return mapPaymentLink((data?.link ?? {}) as Record<string, unknown>);
}

/** "Payment 1 · ₹5,000 · Due on signing" style label for a schedule row. */
export function scheduleRowLabel(row: PaymentScheduleRow, formatAmount: (n: number) => string): string {
  return [row.label, formatAmount(row.amount), row.dayLabel].filter(Boolean).join(" · ");
}
