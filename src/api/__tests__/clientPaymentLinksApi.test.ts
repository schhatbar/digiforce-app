jest.mock("../client", () => ({ apiClient: { get: jest.fn(), post: jest.fn() } }));

import { apiClient } from "../client";
import {
  mapPaymentLink,
  resendClientPaymentLink,
  scheduleRowLabel
} from "../clientPaymentLinksApi";

describe("clientPaymentLinksApi", () => {
  it("maps a listed link", () => {
    const link = mapPaymentLink({
      id: "l1",
      proposalId: null,
      standalone: true,
      installmentIndex: null,
      amount: 5900,
      purposeLabel: "Advance",
      status: "active",
      emailedTo: "a@b.in",
      paid: false,
      createdBy: { id: "u1", name: "Sameer" }
    });
    expect(link).toMatchObject({
      id: "l1",
      standalone: true,
      installmentIndex: null,
      amount: 5900,
      createdByName: "Sameer",
      emailedTo: "a@b.in",
      paid: false
    });
    expect(link.publicUrl).toBeUndefined();
  });

  it("resend posts the optional address and returns the delivery", async () => {
    (apiClient.post as jest.Mock).mockResolvedValue({
      data: {
        success: true,
        data: {
          link: {
            id: "l1",
            amount: 100,
            status: "active",
            publicUrl: "https://x/pay/t",
            renewed: true,
            emailDelivery: { sent: true, to: "c@d.in" }
          }
        }
      }
    });
    const out = await resendClientPaymentLink("c1", "l1", "c@d.in");
    expect(apiClient.post).toHaveBeenCalledWith("/clients/c1/payment-links/l1/resend", { emailTo: "c@d.in" });
    expect(out.publicUrl).toBe("https://x/pay/t");
    expect(out.renewed).toBe(true);
    expect(out.emailDelivery).toEqual({ sent: true, to: "c@d.in", error: undefined });
  });

  it("labels a schedule row", () => {
    expect(scheduleRowLabel({ index: 0, label: "Advance", dayLabel: "On signing", amount: 5000 }, n => `₹${n}`)).toBe(
      "Advance · ₹5000 · On signing"
    );
  });
});
