/** Words, colours and numbers for products, quotations and sales orders on the app. */

export interface Tone {
  bg: string;
  fg: string;
}

const TONES: Record<string, Tone> = {
  grey: { bg: "#F1F5F9", fg: "#475569" },
  blue: { bg: "#EFF6FF", fg: "#1D4ED8" },
  green: { bg: "#ECFDF5", fg: "#047857" },
  amber: { bg: "#FFFBEB", fg: "#B45309" },
  red: { bg: "#FEF2F2", fg: "#B91C1C" },
  teal: { bg: "#F0FDFA", fg: "#0F766E" }
};

const STATUS_TONE: Record<string, keyof typeof TONES> = {
  // quotations
  draft: "grey",
  sent: "blue",
  accepted: "green",
  rejected: "red",
  expired: "amber",
  cancelled: "grey",
  // orders
  confirmed: "blue",
  part_dispatched: "amber",
  dispatched: "green",
  // dispatches
  packing: "amber",
  // invoices
  not_invoiced: "grey",
  partly: "amber",
  invoiced: "green"
};

export function statusTone(status: string | null | undefined): Tone {
  return TONES[STATUS_TONE[String(status || "")] ?? "grey"];
}

/** ₹1,22,477 (no paise when whole). */
export function formatMoney(value: number | null | undefined): string {
  const n = Number(value);
  const amount = Number.isFinite(n) ? n : 0;
  const whole = Math.abs(amount - Math.round(amount)) < 0.005;
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2
  })}`;
}

/** "120 pcs", "1.5 kg", "2" (no unit). */
export function formatQty(qty: number | null | undefined, unit?: string | null): string {
  const n = Number(qty);
  const text = Number.isFinite(n) ? String(Math.round(n * 1000) / 1000) : "0";
  return unit ? `${text} ${unit}` : text;
}

/** 16 Dec 2026 (the stored calendar day). */
export function formatDocDate(value: string | null | undefined): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** Whether a quotation can still be answered or sent. */
export function quotationIsOpen(status: string): boolean {
  return status === "draft" || status === "sent" || status === "expired";
}

/** A sent or accepted latest quotation without an order can become one. */
export function quotationCanBecomeOrder(q: {
  status: string;
  superseded?: boolean;
  orderId?: string | null;
}): boolean {
  return (q.status === "sent" || q.status === "accepted") && !q.superseded && !q.orderId;
}

/** The line total the app shows before saving, the same way the server works it out. */
export function estimateLineTotal(input: {
  unitPrice: number;
  qty: number;
  discountPercent?: number;
  gstRate: number;
  priceIncludesTax?: boolean;
}): number {
  const gross = Number(input.unitPrice || 0) * Number(input.qty || 0);
  const afterDiscount = gross * (1 - Number(input.discountPercent || 0) / 100);
  const total = input.priceIncludesTax ? afterDiscount : afterDiscount * (1 + Number(input.gstRate || 0) / 100);
  return Math.round(total * 100) / 100;
}
