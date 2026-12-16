import {
  estimateLineTotal,
  formatDocDate,
  formatMoney,
  formatQty,
  quotationCanBecomeOrder,
  quotationIsOpen,
  statusTone
} from "../salesDocFormat";
import { whatsappUrl } from "../whatsappLink";

describe("salesDocFormat", () => {
  it("formats rupees without paise when the amount is whole", () => {
    expect(formatMoney(122477)).toBe("₹1,22,477");
    expect(formatMoney(10.5)).toBe("₹10.50");
    expect(formatMoney(undefined)).toBe("₹0");
  });

  it("formats quantities with their unit", () => {
    expect(formatQty(120, "pcs")).toBe("120 pcs");
    expect(formatQty(1.5, "kg")).toBe("1.5 kg");
    expect(formatQty(2)).toBe("2");
  });

  it("shows the stored calendar day", () => {
    expect(formatDocDate("2026-12-16T00:00:00.000Z")).toMatch(/16 Dec 2026/);
    expect(formatDocDate(null)).toBe("");
    expect(formatDocDate("not a date")).toBe("");
  });

  it("knows which quotations are open and which can become orders", () => {
    expect(quotationIsOpen("sent")).toBe(true);
    expect(quotationIsOpen("accepted")).toBe(false);
    expect(quotationCanBecomeOrder({ status: "accepted" })).toBe(true);
    expect(quotationCanBecomeOrder({ status: "sent", orderId: "o1" })).toBe(false);
    expect(quotationCanBecomeOrder({ status: "sent", superseded: true })).toBe(false);
    expect(quotationCanBecomeOrder({ status: "draft" })).toBe(false);
  });

  it("works out a line total like the server", () => {
    expect(estimateLineTotal({ unitPrice: 100, qty: 10, discountPercent: 10, gstRate: 18 })).toBe(1062);
    expect(estimateLineTotal({ unitPrice: 118, qty: 1, gstRate: 18, priceIncludesTax: true })).toBe(118);
  });

  it("gives each status a colour and falls back to grey", () => {
    expect(statusTone("accepted").fg).toBe("#047857");
    expect(statusTone("unknown")).toEqual(statusTone("draft"));
  });
});

describe("whatsappUrl", () => {
  it("adds India's code to 10-digit and 0-prefixed numbers", () => {
    expect(whatsappUrl("98765 43210", "Hi")).toBe("https://wa.me/919876543210?text=Hi");
    expect(whatsappUrl("09876543210", "a b")).toBe("https://wa.me/919876543210?text=a%20b");
  });

  it("returns null when the number is too short", () => {
    expect(whatsappUrl("12345", "Hi")).toBeNull();
    expect(whatsappUrl(null, "Hi")).toBeNull();
  });
});
