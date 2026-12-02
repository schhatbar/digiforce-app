import { followUpSubmitToCreateBody } from "../followUpCreateBody";

describe("followUpSubmitToCreateBody", () => {
  it("keeps Talked / Not talked on Call logs", () => {
    const body = followUpSubmitToCreateBody(
      {
        type: "call",
        notes: "Reached the buyer",
        meetingPurpose: "feedback",
        callResult: "talked"
      },
      { leadId: "lead-1" }
    );
    expect(body.callResult).toBe("talked");
    expect(body.meetingPurpose).toBe("feedback");
    expect(body.leadId).toBe("lead-1");
  });

  it("still sends callResult on Call when Talked / Not talked is missing", () => {
    const body = followUpSubmitToCreateBody(
      { type: "call", notes: "Tried the line" },
      { clientId: "client-1" }
    );
    expect(body.callResult).toBe("");
    expect(body.clientId).toBe("client-1");
  });
});
