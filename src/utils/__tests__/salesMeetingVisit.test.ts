import { requiresOnSiteGps, visitStatusLabel, dayRangeIso, isManualCompleteAllowed } from "../salesMeetingVisit";

describe("salesMeetingVisit helpers", () => {
  it("requires GPS only for in-person meeting follow-ups", () => {
    expect(requiresOnSiteGps("meeting")).toBe(true);
    expect(requiresOnSiteGps({ type: "online_meeting" })).toBe(false);
    expect(requiresOnSiteGps({ type: "call" })).toBe(false);
  });

  it("labels visit status for people, not raw codes", () => {
    expect(visitStatusLabel("in_meeting")).toBe("In meeting");
    expect(visitStatusLabel("completed_on_site")).toBe("Completed on site");
    expect(visitStatusLabel(null)).toBe("Not started");
  });

  it("treats manualCompleteAllowedAt as allowed", () => {
    expect(isManualCompleteAllowed({ manualCompleteAllowedAt: "2026-10-03T10:00:00.000Z" })).toBe(true);
    expect(isManualCompleteAllowed({ manualCompleteAllowedAt: null })).toBe(false);
  });

  it("builds a local day ISO range", () => {
    const d = new Date(2026, 8, 14, 15, 30, 0);
    const range = dayRangeIso(d);
    expect(new Date(range.from).getHours()).toBe(0);
    expect(new Date(range.to).getHours()).toBe(23);
  });
});
