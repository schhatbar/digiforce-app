import type { CreateFollowUpInput } from "@api/salesApi";
import type { FollowUpFormSubmit } from "@components/sales/FollowUpForm";

/** Map the activity form payload onto createFollowUp so Call result is never dropped. */
export function followUpSubmitToCreateBody(
  payload: FollowUpFormSubmit,
  parent: { leadId: string } | { clientId: string }
): CreateFollowUpInput {
  const body: CreateFollowUpInput = {
    ...parent,
    type: payload.type,
    notes: payload.notes,
    ...(payload.tbroAt ? { tbroAt: payload.tbroAt } : {}),
    ...(payload.meetingPurpose ? { meetingPurpose: payload.meetingPurpose } : {})
  };
  if (payload.type === "call") {
    body.callResult = payload.callResult || "";
  }
  return body;
}
