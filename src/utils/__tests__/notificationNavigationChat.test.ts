jest.mock("@navigation/navigationRef", () => ({ navigationRef: { isReady: () => false, navigate: jest.fn() } }));
import { getNotificationInboxTarget } from "@utils/notificationNavigation";
import type { AppNotification } from "@api/notificationsApi";

const n = (meta: Record<string, unknown>) => ({ type: "CHAT_DM", referenceModel: "ChatMessage", referenceId: "m1", meta }) as unknown as AppNotification;

describe("chat notifications open the right screen", () => {
  it("opens the channel for a direct message or mention", () => {
    expect(getNotificationInboxTarget(n({ channelId: "c1", threadRootId: null }))).toEqual({ name: "ChatChannel", params: { channelId: "c1" } });
  });
  it("opens the thread for a thread reply", () => {
    expect(getNotificationInboxTarget(n({ channelId: "c1", threadRootId: "r1" }))).toEqual({ name: "ChatThread", params: { channelId: "c1", rootId: "r1" } });
  });
});
