import {
  MEETING_PURPOSES,
  formatMeetingPurpose,
  normalizeMeetingPurpose
} from "../salesMeetingPurpose";

describe("meeting purpose spelling", () => {
  it("exposes Upsell as the picker label and value", () => {
    const opt = MEETING_PURPOSES.find(p => p.value === "upsell");
    expect(opt?.label).toBe("Upsell");
    expect(MEETING_PURPOSES.some(p => p.value === "upsale")).toBe(false);
  });

  it("maps the old upsale spelling to upsell", () => {
    expect(normalizeMeetingPurpose("upsale")).toBe("upsell");
    expect(normalizeMeetingPurpose("Upsale")).toBe("upsell");
    expect(formatMeetingPurpose("upsale")).toBe("Upsell");
    expect(formatMeetingPurpose("upsell")).toBe("Upsell");
  });
});
