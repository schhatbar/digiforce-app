/** Booking-guard errors need more than the default 4s error toast. */
export const BOOKING_BLOCK_TOAST_MS = 15000;

export function isBookingBlockMessage(message: string | null | undefined): boolean {
  const text = String(message || "");
  return (
    /overdue follow-up dates/i.test(text) ||
    /overdue booked meetings?/i.test(text) ||
    /\bstill overdue\b/i.test(text) ||
    /^Cannot create this lead\./i.test(text)
  );
}

export function isOpenBookingConflictMessage(message: string | null | undefined): boolean {
  const text = String(message || "");
  return (
    /already has an open booked meeting/i.test(text) ||
    /Complete this in-person meeting/i.test(text) ||
    /already in progress/i.test(text)
  );
}

export function isLongBookingErrorMessage(message: string | null | undefined): boolean {
  return isBookingBlockMessage(message) || isOpenBookingConflictMessage(message);
}

/**
 * Keep the API message as-is so overdue meeting names and due dates stay visible.
 */
export function sanitizeBookingBlockMessage(message: string | null | undefined): string {
  return String(message || "").trim();
}
