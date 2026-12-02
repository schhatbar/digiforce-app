import {
  OPEN_BOOKING_EXISTS_MESSAGE_CLIENT,
  OPEN_BOOKING_EXISTS_MESSAGE_LEAD,
  OPEN_ON_SITE_BOOKING_BLOCK_MESSAGE,
  OPEN_ON_SITE_IN_PROGRESS_MESSAGE,
  isOnSiteMeetingIncomplete,
  openBookedMeetingConflictMessage
} from "../salesMeetingBooking";

describe("open booked meeting conflict copy", () => {
  it("asks to complete GPS when an in-person booking is still open", () => {
    expect(
      isOnSiteMeetingIncomplete({ type: "meeting", visitStatus: "not_started", completedAt: null })
    ).toBe(true);
    expect(
      openBookedMeetingConflictMessage(
        { type: "meeting", visitStatus: "not_started", completedAt: null },
        "client"
      )
    ).toBe(OPEN_ON_SITE_BOOKING_BLOCK_MESSAGE);
  });

  it("asks to tap Complete meeting when the visit is already in progress", () => {
    expect(
      openBookedMeetingConflictMessage(
        { type: "meeting", visitStatus: "in_meeting", completedAt: null },
        "lead"
      )
    ).toBe(OPEN_ON_SITE_IN_PROGRESS_MESSAGE);
  });

  it("uses client vs lead copy when GPS is not required", () => {
    expect(
      openBookedMeetingConflictMessage(
        { type: "online_meeting", visitStatus: null, completedAt: null },
        "client"
      )
    ).toBe(OPEN_BOOKING_EXISTS_MESSAGE_CLIENT);
    expect(
      openBookedMeetingConflictMessage(
        { type: "online_meeting", visitStatus: null, completedAt: null },
        "lead"
      )
    ).toBe(OPEN_BOOKING_EXISTS_MESSAGE_LEAD);
  });

  it("does not warn after on-site complete", () => {
    expect(
      isOnSiteMeetingIncomplete({
        type: "meeting",
        visitStatus: "completed_on_site",
        completedAt: "2026-09-28T10:00:00.000Z"
      })
    ).toBe(false);
  });
});
