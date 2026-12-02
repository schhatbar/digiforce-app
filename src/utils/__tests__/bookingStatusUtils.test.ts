import { normalizeBookingStatus } from "../bookingStatusUtils";
import type { LeadBookingStatus } from "@api/salesApi";
import type { SalesLead } from "@types/domain";

describe("normalizeBookingStatus", () => {
  const emptyLeads = new Map<string, SalesLead>();

  it("does not treat future follow-up dates as actionable overdue", () => {
    const status: LeadBookingStatus = {
      blocked: true,
      overdueLeadCount: 1,
      overdueFollowUpCount: 0,
      overdueLeads: [
        {
          id: "lead-1",
          companyName: "Acme",
          followUpAt: "2099-01-15T10:00:00.000Z"
        }
      ],
      overdueFollowUps: []
    };

    const result = normalizeBookingStatus(status, emptyLeads);
    expect(result.actionableItems).toHaveLength(0);
    expect(result.blocked).toBe(false);
  });

  it("keeps an overdue booked meeting even when the lead follow-up date is already current", () => {
    const status: LeadBookingStatus = {
      blocked: true,
      overdueLeadCount: 0,
      overdueFollowUpCount: 1,
      overdueLeads: [],
      overdueFollowUps: [
        {
          id: "fu-1",
          leadId: "lead-1",
          dueAt: "2020-01-01T10:00:00.000Z",
          companyName: "Acme",
          leadFollowUpAt: "2099-06-01T10:00:00.000Z",
          isBookedMeeting: true
        }
      ]
    };

    const result = normalizeBookingStatus(status, emptyLeads);
    expect(result.actionableItems).toHaveLength(1);
    expect(result.blocked).toBe(true);
  });

  it("ignores stale open follow-up when leadFollowUpAt is already in the future", () => {
    const status: LeadBookingStatus = {
      blocked: true,
      overdueLeadCount: 0,
      overdueFollowUpCount: 1,
      overdueLeads: [],
      overdueFollowUps: [
        {
          id: "fu-1",
          leadId: "lead-1",
          dueAt: "2020-01-01T10:00:00.000Z",
          companyName: "Acme",
          leadFollowUpAt: "2099-06-01T10:00:00.000Z"
        }
      ]
    };

    const result = normalizeBookingStatus(status, emptyLeads);
    expect(result.actionableItems).toHaveLength(0);
    expect(result.blocked).toBe(false);
  });

  it("keeps truly past-due lead follow-ups as actionable", () => {
    const status: LeadBookingStatus = {
      blocked: true,
      overdueLeadCount: 1,
      overdueFollowUpCount: 0,
      overdueLeads: [
        {
          id: "lead-1",
          companyName: "Acme",
          followUpAt: "2020-01-01T10:00:00.000Z"
        }
      ],
      overdueFollowUps: []
    };

    const result = normalizeBookingStatus(status, emptyLeads);
    expect(result.actionableItems).toHaveLength(1);
    expect(result.actionableItems[0]?.leadId).toBe("lead-1");
    expect(result.blocked).toBe(true);
  });

  it("excludes the current lead so overdue leads do not deadlock each other on detail", () => {
    const status: LeadBookingStatus = {
      blocked: true,
      overdueLeadCount: 2,
      overdueFollowUpCount: 0,
      overdueLeads: [
        {
          id: "lead-a",
          companyName: "Alpha",
          followUpAt: "2020-01-01T10:00:00.000Z"
        },
        {
          id: "lead-b",
          companyName: "Beta",
          followUpAt: "2020-01-02T10:00:00.000Z"
        }
      ],
      overdueFollowUps: []
    };

    const result = normalizeBookingStatus(status, emptyLeads, { excludeLeadId: "lead-a" });
    expect(result.actionableItems).toHaveLength(1);
    expect(result.actionableItems[0]?.leadId).toBe("lead-b");
    expect(result.blocked).toBe(true);
  });

  it("keeps a client-only overdue booked meeting without a leadId", () => {
    const status: LeadBookingStatus = {
      blocked: true,
      overdueLeadCount: 0,
      overdueFollowUpCount: 1,
      overdueLeads: [],
      overdueFollowUps: [
        {
          id: "fu-client",
          leadId: null,
          clientId: "client-1",
          dueAt: "2020-01-01T10:00:00.000Z",
          companyName: "Sujal Auto Industries",
          isBookedMeeting: true
        }
      ]
    };

    const result = normalizeBookingStatus(status, emptyLeads);
    expect(result.actionableItems).toHaveLength(1);
    expect(result.actionableItems[0]?.companyName).toBe("Sujal Auto Industries");
    expect(result.actionableItems[0]?.leadId).toBeNull();
    expect(result.actionableItems[0]?.clientId).toBe("client-1");
    expect(result.blocked).toBe(true);
  });

  it("drops Order-Lost when the lead stage is known", () => {
    const lostLead = {
      id: "lead-lost",
      companyName: "Amarbhai Arvi Industries",
      stage: "ORDER_LOST"
    } as SalesLead;
    const leadsById = new Map<string, SalesLead>([["lead-lost", lostLead]]);
    const status: LeadBookingStatus = {
      blocked: true,
      overdueLeadCount: 1,
      overdueFollowUpCount: 1,
      overdueLeads: [
        {
          id: "lead-lost",
          companyName: "Amarbhai Arvi Industries",
          followUpAt: "2020-01-01T10:00:00.000Z"
        }
      ],
      overdueFollowUps: [
        {
          id: "fu-lost",
          leadId: "lead-lost",
          dueAt: "2020-01-01T10:00:00.000Z",
          companyName: "Amarbhai Arvi Industries",
          isBookedMeeting: true
        }
      ]
    };

    const result = normalizeBookingStatus(status, leadsById);
    expect(result.actionableItems).toHaveLength(0);
    expect(result.blocked).toBe(false);
  });
});
