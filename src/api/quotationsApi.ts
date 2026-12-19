import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

/** Quotations (`/api/quotations`, keys quotations.*). */

export type QuotationStatus = "draft" | "sent" | "accepted" | "rejected" | "expired" | "cancelled";

export interface SalesDocCustomer {
  name: string;
  contactName?: string;
  email?: string;
  phone?: string;
  gstin?: string;
  billingAddress?: string;
  shippingAddress?: string;
}

export interface SalesDocLine {
  id: string;
  productId?: string | null;
  variantId?: string | null;
  name: string;
  description?: string;
  hsnSac?: string;
  unit?: string;
  qty: number;
  unitPrice: number;
  priceIncludesTax?: boolean;
  discountPercent: number;
  gstRate: number;
  taxable: number;
  tax: number;
  total: number;
}

export interface QuotationRow {
  id: string;
  number: string;
  status: QuotationStatus;
  statusLabel: string;
  customerName: string;
  contactName?: string;
  leadId?: string | null;
  clientId?: string | null;
  issueDate?: string | null;
  validUntil?: string | null;
  lineCount: number;
  total: number;
  sentAt?: string | null;
  decidedAt?: string | null;
  superseded?: boolean;
  orderId?: string | null;
}

export interface Quotation extends QuotationRow {
  /** The company's own fields (custom fields): { key: value }. Shown read-only. */
  customFields?: Record<string, unknown>;
  revision?: number;
  customer: SalesDocCustomer;
  taxType?: "intra" | "inter";
  lines: SalesDocLine[];
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  roundOff: number;
  notes?: string;
  terms?: string;
  sentTo?: string;
  acceptedName?: string;
  rejectReason?: string;
}

export interface QuotationCan {
  view: boolean;
  create: boolean;
  edit: boolean;
  send: boolean;
  decide: boolean;
  discount: boolean;
}

export interface QuotationListParams {
  status?: QuotationStatus;
  /** Search text (number, customer, product name). */
  q?: string;
  leadId?: string;
  clientId?: string;
  limit?: number;
  offset?: number;
}

export interface QuotationListResponse {
  quotations: QuotationRow[];
  total: number;
  hasMore: boolean;
  nextOffset: number | null;
  counts?: Partial<Record<QuotationStatus, { count: number; value: number }>>;
  can?: QuotationCan;
}

export interface QuotationDetailResponse {
  quotation: Quotation;
  link?: string | null;
  can?: QuotationCan;
}

export interface QuotationLineInput {
  productId: string;
  variantId?: string | null;
  qty: number;
  discountPercent?: number;
}

export interface CreateQuotationInput {
  leadId?: string;
  clientId?: string;
  lines: QuotationLineInput[];
  notes?: string;
}

export interface SendQuotationResult {
  quotation: Quotation;
  link: string;
  emailed: boolean;
  whatsappText?: string;
  phone?: string;
}

export async function listQuotations(params: QuotationListParams = {}): Promise<QuotationListResponse> {
  const res = await apiClient.get("/quotations", { params: { limit: 50, ...params } });
  const data = unwrapApiData<QuotationListResponse>(res.data);
  return { ...data, quotations: data.quotations ?? [] };
}

export async function getQuotation(id: string): Promise<QuotationDetailResponse> {
  const res = await apiClient.get(`/quotations/${id}`);
  return unwrapApiData<QuotationDetailResponse>(res.data);
}

export async function createQuotation(body: CreateQuotationInput): Promise<Quotation> {
  const res = await apiClient.post("/quotations", body);
  return unwrapApiData<{ quotation: Quotation }>(res.data).quotation;
}

/** Marks it sent and returns the customer link; with email true it is also emailed with the PDF. */
export async function sendQuotation(
  id: string,
  body: { email?: boolean; to?: string; message?: string } = {}
): Promise<SendQuotationResult> {
  const res = await apiClient.post(`/quotations/${id}/send`, body);
  return unwrapApiData<SendQuotationResult>(res.data);
}

/** Records the customer's answer given on a call or in person. */
export async function decideQuotation(
  id: string,
  body: { outcome: "accepted" | "rejected"; name?: string; reason?: string }
): Promise<Quotation> {
  const res = await apiClient.post(`/quotations/${id}/decide`, body);
  return unwrapApiData<{ quotation: Quotation }>(res.data).quotation;
}
