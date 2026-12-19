import type { ChatChannel, ChatMessage, ChatPerson } from "@api/chatApi";

/** Chat text for the app: plain text, with <@id> mentions shown as @Name and markdown marks removed. */
export function chatPlainText(body: string, people: Map<string, string>): string {
  return String(body || "")
    .replace(/<@([a-f0-9]{24})>/gi, (_m, id: string) => `@${people.get(id) || "someone"}`)
    .replace(/\*\*([^*\n]+)\*\*/g, "$1")
    .replace(/```([\s\S]*?)```/g, "$1")
    .replace(/`([^`\n]+)`/g, "$1")
    .replace(/(^|\s)_([^_\n]+)_(?=\s|$)/g, "$1$2")
    .replace(/~([^~\n]+)~/g, "$1");
}

/** id → name from channel members and the senders of loaded messages. */
export function chatPeopleMap(members: ChatPerson[] = [], messages: ChatMessage[] = []): Map<string, string> {
  const map = new Map<string, string>();
  for (const p of members) if (p?.id && p.name) map.set(p.id, p.name);
  for (const m of messages) if (m.user?.id && m.user.name) map.set(m.user.id, m.user.name);
  return map;
}

export function chatChannelTitle(c: Pick<ChatChannel, "type" | "name"> | null | undefined): string {
  if (!c) return "Chat";
  if (c.type === "dm" || c.type === "group_dm") return c.name || "Direct message";
  return `#${c.name}`;
}

export function chatSenderName(m: ChatMessage): string {
  if (m.senderKind === "bot") return m.bot?.name || "App";
  if (m.senderKind === "system") return "DigiForce";
  return m.user?.name || "Former user";
}

export function chatTime(at: string | null | undefined): string {
  if (!at) return "";
  const d = new Date(at);
  return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export function chatDayLabel(at: string | null | undefined, now = new Date()): string {
  if (!at) return "";
  const d = new Date(at);
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(now) - day(d)) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: d.getFullYear() === now.getFullYear() ? undefined : "numeric" });
}

export function chatFileSize(bytes: number): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Messages by the same person within 5 minutes show their name once. */
export function chatSameGroup(a: ChatMessage | undefined, b: ChatMessage | undefined): boolean {
  if (!a || !b) return false;
  if (a.senderKind !== "user" || b.senderKind !== "user") return false;
  if (a.user?.id !== b.user?.id) return false;
  return Math.abs(new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()) < 5 * 60 * 1000;
}

/** Adds or replaces messages by id and keeps them oldest first. */
export function mergeChatMessages(list: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const byId = new Map(list.map(m => [m.id, m]));
  for (const m of incoming) {
    // A message we sent and already show under its temporary id.
    if (m.clientMsgId) {
      for (const [id, old] of byId) if (old.clientMsgId === m.clientMsgId && id !== m.id) byId.delete(id);
    }
    byId.set(m.id, m);
  }
  return [...byId.values()].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime() || a.id.localeCompare(b.id));
}
