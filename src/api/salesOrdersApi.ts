import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";
import type { SalesDocCustomer, SalesDocLine } from "./quotationsApi";

/** Sales orders and dispatches (`/api/sales-orders`, `/api/dispatches`; keys orders.*, dispatch.*). */

export type SalesOrderStatus = "draft" | "confirmed" | "part_dispatched" | "dispatched" | "cancelled";
export type InvoiceState = "not_invoiced" | "partly" | "invoiced";

export interface SalesOrderRow {
  id: string;
  number: string;
  status: SalesOrderStatus;
  statusLabel: string;
  customerName: string;
  contactName?: string;
  leadId?: string | null;
  clientId?: string | null;
  quotationId?: string | null;
  orderDate?: string | null;
  expectedDate?: string | null;
  customerPoNumber?: string;
  lineCount: number;
  dispatchedPercent: number;
  total: number;
  invoiceState?: InvoiceState;
  invoiceStateLabel?: string;
}

export interface SalesOrderLine extends SalesDocLine {
  dispatchedQty: number;
  reservedQty?: number;
  leftQty: number;
}

export interface SalesOrder extends SalesOrderRow {
  /** The company's own fields (custom fields): { key: value }. Shown read-only. */
  customFields?: Record<string, unknown>;
  customer: SalesDocCustomer;
  lines: SalesOrderLine[];
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  roundOff: number;
  notes?: string;
  cancelReason?: string;
}

export interface DispatchLine {
  orderLineId: string;
  name: string;
  unit?: string;
  qty: number;
}

export interface Dispatch {
  id: string;
  number: string;
  status: "packing" | "dispatched" | "cancelled";
  statusLabel?: string;
  /** Only on a single dispatch (GET /dispatches/:id), not in an order's list. */
  lines?: DispatchLine[];
  lineCount?: number;
  qty?: number;
  dispatchDate?: string | null;
  transporter?: string;
  vehicleNumber?: string;
  trackingNumber?: string;
  dispatchedAt?: string | null;
  createdAt?: string | null;
}

export interface SalesOrderCan {
  view: boolean;
  create: boolean;
  edit: boolean;
  confirm: boolean;
  cancel: boolean;
  dispatchView: boolean;
  dispatchCreate: boolean;
  dispatchComplete: boolean;
}

export interface OrderInvoicing {
  accountingOn: boolean;
  state: InvoiceState;
  stateLabel: string;
  invoices: Array<{ id: string; number: string; state: string; total?: number; invoiceDate?: string | null }>;
}

export interface SalesOrderDetailResponse {
  order: SalesOrder;
  dispatches: Dispatch[];
  stockByLine?: Record<string, { onHand: number; reserved: number; free: number }>;
  invoicing?: OrderInvoicing;
  can?: SalesOrderCan;
}

export interface SalesOrderListParams {
  status?: SalesOrderStatus | "open";
  late?: boolean;
  /** Search text (number, customer, product name). */
  q?: string;
  leadId?: string;
  clientId?: string;
  limit?: number;
  offset?: number;
}

export interface SalesOrderListResponse {
  orders: SalesOrderRow[];
  total: number;
  hasMore: boolean;
  nextOffset: number | null;
  counts?: Partial<Record<SalesOrderStatus, { count: number; value: number }>>;
  late?: number;
  can?: SalesOrderCan;
}

export async function listSalesOrders(params: SalesOrderListParams = {}): Promise<SalesOrderListResponse> {
  const res = await apiClient.get("/sales-orders", { params: { limit: 50, ...params } });
  const data = unwrapApiData<SalesOrderListResponse>(res.data);
  return { ...data, orders: data.orders ?? [] };
}

export async function getSalesOrder(id: string): Promise<SalesOrderDetailResponse> {
  const res = await apiClient.get(`/sales-orders/${id}`);
  const data = unwrapApiData<SalesOrderDetailResponse>(res.data);
  return { ...data, dispatches: data.dispatches ?? [] };
}

/** Makes a draft order from a sent or accepted quotation (markAccepted records a sent one as accepted). */
export async function orderFromQuotation(
  quotationId: string,
  body: { markAccepted?: boolean } = {}
): Promise<SalesOrder> {
  const res = await apiClient.post(`/sales-orders/from-quotation/${quotationId}`, body);
  return unwrapApiData<{ order: SalesOrder }>(res.data).order;
}

export interface ConfirmOrderResult {
  order: SalesOrder;
  /** Lines with less free stock than ordered (the order is confirmed anyway). */
  short: Array<{ lineId: string; name: string; ordered: number; free: number; short: number; unit: string }>;
}

export async function confirmSalesOrder(id: string): Promise<ConfirmOrderResult> {
  const res = await apiClient.post(`/sales-orders/${id}/confirm`);
  const data = unwrapApiData<ConfirmOrderResult>(res.data);
  return { ...data, short: data.short ?? [] };
}

/** Marks a packing dispatch as sent: stock goes out and the order moves on. */
export async function completeDispatch(
  dispatchId: string,
  body: { transporter?: string; vehicleNumber?: string; trackingNumber?: string } = {}
): Promise<Dispatch> {
  const res = await apiClient.post(`/dispatches/${dispatchId}/complete`, body);
  return unwrapApiData<{ dispatch: Dispatch }>(res.data).dispatch;
}
