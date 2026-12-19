import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

/** DigiForce Chat (`/api/chat`, keys chat.*). Same endpoints as the web and desktop apps. */

export interface ChatPerson {
  id: string;
  name: string;
  email?: string;
  online?: boolean;
  status?: { emoji?: string; text?: string } | null;
}

export interface ChatChannel {
  id: string;
  type: "public" | "private" | "dm" | "group_dm";
  name: string;
  topic?: string;
  unread?: number;
  mentions?: number;
  muted?: boolean;
  starred?: boolean;
  archivedAt?: string | null;
  lastMessageAt?: string | null;
  members?: ChatPerson[];
  memberCount?: number;
  joined?: boolean;
}

export interface ChatAttachment {
  id: string;
  name: string;
  size: number;
  mimeType: string;
}

export interface ChatReaction {
  emoji: string;
  count: number;
  mine: boolean;
}

export interface ChatMessage {
  id: string;
  channelId: string;
  senderKind: "user" | "bot" | "system";
  user: ChatPerson | null;
  bot: { name: string } | null;
  body: string;
  card?: { title?: string; text?: string; url?: string } | null;
  threadRootId: string | null;
  replyCount: number;
  attachments: ChatAttachment[];
  reactions: ChatReaction[];
  pinned: boolean;
  editedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  clientMsgId?: string | null;
  call?: { kind?: string; status?: string } | null;
}

export interface ChatChannelsResponse {
  channels: ChatChannel[];
  directMessages: ChatChannel[];
  totals: { unread: number; mentions: number };
}

const seg = (v: string) => encodeURIComponent(v);

export async function listChatChannels(): Promise<ChatChannelsResponse> {
  const res = await apiClient.get("/chat/channels");
  return unwrapApiData<ChatChannelsResponse>(res.data);
}

export async function browseChatChannels(q = ""): Promise<ChatChannel[]> {
  const res = await apiClient.get("/chat/channels/browse", { params: { q } });
  return unwrapApiData<{ channels: ChatChannel[] }>(res.data).channels ?? [];
}

export async function getChatChannel(id: string): Promise<ChatChannel> {
  const res = await apiClient.get(`/chat/channels/${seg(id)}`);
  return unwrapApiData<{ channel: ChatChannel }>(res.data).channel;
}

export async function joinChatChannel(id: string): Promise<void> {
  await apiClient.post(`/chat/channels/${seg(id)}/join`);
}

export async function listChatMessages(
  id: string,
  params: { before?: string; after?: string; limit?: number } = {}
): Promise<{ messages: ChatMessage[]; hasMore: boolean }> {
  const res = await apiClient.get(`/chat/channels/${seg(id)}/messages`, { params });
  return unwrapApiData<{ messages: ChatMessage[]; hasMore: boolean }>(res.data);
}

export async function sendChatMessage(
  id: string,
  body: { body: string; threadRootId?: string; clientMsgId?: string }
): Promise<ChatMessage> {
  const res = await apiClient.post(`/chat/channels/${seg(id)}/messages`, body);
  return unwrapApiData<{ message: ChatMessage }>(res.data).message;
}

export async function getChatThread(messageId: string): Promise<{ root: ChatMessage; replies: ChatMessage[] }> {
  const res = await apiClient.get(`/chat/messages/${seg(messageId)}/thread`);
  return unwrapApiData<{ root: ChatMessage; replies: ChatMessage[] }>(res.data);
}

export async function markChatRead(id: string, messageId?: string): Promise<void> {
  await apiClient.post(`/chat/channels/${seg(id)}/read`, { messageId });
}

export async function reactToChatMessage(messageId: string, emoji: string, add: boolean): Promise<void> {
  if (add) await apiClient.post(`/chat/messages/${seg(messageId)}/reactions`, { emoji });
  else await apiClient.delete(`/chat/messages/${seg(messageId)}/reactions`, { params: { emoji } });
}

export async function getChatFileUrl(messageId: string, attachmentId: string): Promise<string> {
  const res = await apiClient.get(`/chat/messages/${seg(messageId)}/attachments/${seg(attachmentId)}`, { params: { json: 1 } });
  return unwrapApiData<{ url: string }>(res.data).url;
}

export async function findChatPeople(q = ""): Promise<ChatPerson[]> {
  const res = await apiClient.get("/chat/people", { params: { q, limit: 20 } });
  return unwrapApiData<{ people: ChatPerson[] }>(res.data).people ?? [];
}

export async function openChatDirectMessage(userIds: string[]): Promise<ChatChannel> {
  const res = await apiClient.post("/chat/dm", { userIds });
  return unwrapApiData<{ channel: ChatChannel }>(res.data).channel;
}

/** Everything that changed in my channels since a time (new, edited, reacted, deleted messages). */
export async function getChatUpdates(since: string): Promise<{ now: string; messages: ChatMessage[]; channelIds: string[] }> {
  const res = await apiClient.get("/chat/updates", { params: { since } });
  return unwrapApiData<{ now: string; messages: ChatMessage[]; channelIds: string[] }>(res.data);
}
