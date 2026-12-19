import { chatChannelTitle, chatDayLabel, chatPlainText, chatSameGroup, mergeChatMessages } from "@utils/chatText";
import type { ChatMessage } from "@api/chatApi";

const msg = (over: Partial<ChatMessage>): ChatMessage => ({
  id: "m1",
  channelId: "c1",
  senderKind: "user",
  user: { id: "u1", name: "Priya" },
  bot: null,
  body: "",
  threadRootId: null,
  replyCount: 0,
  attachments: [],
  reactions: [],
  pinned: false,
  editedAt: null,
  deletedAt: null,
  createdAt: "2026-12-19T10:00:00.000Z",
  ...over
});

describe("chatText", () => {
  it("shows mentions by name and drops markdown marks", () => {
    const people = new Map([["0123456789abcdef01234567", "Ravi"]]);
    expect(chatPlainText("Hi <@0123456789abcdef01234567>, **done** with `deploy` ~late~", people)).toBe("Hi @Ravi, done with deploy late");
    expect(chatPlainText("<@aaaaaaaaaaaaaaaaaaaaaaaa> ok", new Map())).toBe("@someone ok");
  });

  it("titles channels and direct messages", () => {
    expect(chatChannelTitle({ type: "public", name: "general" })).toBe("#general");
    expect(chatChannelTitle({ type: "dm", name: "Priya Nair" })).toBe("Priya Nair");
  });

  it("labels today and yesterday", () => {
    const now = new Date(2026, 11, 19, 15, 0);
    expect(chatDayLabel(new Date(2026, 11, 19, 9, 0).toISOString(), now)).toBe("Today");
    expect(chatDayLabel(new Date(2026, 11, 18, 9, 0).toISOString(), now)).toBe("Yesterday");
  });

  it("groups messages by the same person within 5 minutes", () => {
    const a = msg({ id: "a" });
    expect(chatSameGroup(a, msg({ id: "b", createdAt: "2026-12-19T10:04:00.000Z" }))).toBe(true);
    expect(chatSameGroup(a, msg({ id: "b", createdAt: "2026-12-19T10:06:00.000Z" }))).toBe(false);
    expect(chatSameGroup(a, msg({ id: "b", user: { id: "u2", name: "Ravi" } }))).toBe(false);
  });

  it("merges new messages, replaces the temporary copy of a sent one, keeps time order", () => {
    const pending = msg({ id: "tmp-1", clientMsgId: "k1", body: "hello", createdAt: "2026-12-19T10:05:00.000Z" });
    const list = mergeChatMessages([msg({ id: "a" }), pending], [msg({ id: "real", clientMsgId: "k1", body: "hello", createdAt: "2026-12-19T10:05:01.000Z" }), msg({ id: "z", createdAt: "2026-12-19T09:00:00.000Z" })]);
    expect(list.map(m => m.id)).toEqual(["z", "a", "real"]);
  });
});
