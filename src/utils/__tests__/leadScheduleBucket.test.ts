import {
  buildSupplementalDueByLeadId,
  getEffectiveFollowUpAt,
  isLeadFollowUpOverdue,
  partitionLeadsByListTab
} from "@utils/leadScheduleBucket";
import { getCalendarDayBucket } from "@utils/calendarDay";

describe("calendarDay", () => {
  it("treats YYYY-MM-DD as a calendar date without UTC day shift", () => {
    expect(getCalendarDayBucket("2026-07-01", "Asia/Kolkata")).toBe("past");
    expect(getCalendarDayBucket("2099-12-31", "Asia/Kolkata")).toBe("future");
  });
});

describe("leadScheduleBucket", () => {
  const lead = {
    id: "lead-1",
    followUpAt: "2099-01-01T00:00:00.000Z",
    stage: "PROSPECT" as const
  };

  it("marks overdue when open follow-up due is earlier than lead.followUpAt", () => {
    const supplemental = new Map([["lead-1", "2026-07-01"]]);
    const effective = getEffectiveFollowUpAt(lead, supplemental);
    expect(effective).toBe("2026-07-01");
    expect(isLeadFollowUpOverdue(effective, lead.stage)).toBe(true);
  });

  it("partitions overdue tab using supplemental due dates", () => {
    const supplemental = buildSupplementalDueByLeadId({
      overdueFollowUps: [{ leadId: "lead-1", dueAt: "2026-07-01" }]
    });
    const { overdueTab } = partitionLeadsByListTab([lead], { supplementalDueByLeadId: supplemental });
    expect(overdueTab).toHaveLength(1);
    expect(overdueTab[0]?.id).toBe("lead-1");
  });

  it("excludes closure-stage leads from overdue", () => {
    expect(isLeadFollowUpOverdue("2026-07-01", "CLOSURE")).toBe(false);
  });

  it("excludes suspect-stage leads from overdue", () => {
    expect(isLeadFollowUpOverdue("2026-07-01", "SUSPECT")).toBe(false);
    expect(isLeadFollowUpOverdue("2026-07-01", "NEW_LEAD")).toBe(false);
  });
});
