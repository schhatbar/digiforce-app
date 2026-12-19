import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Linking } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import {
  getChatFileUrl,
  getChatThread,
  getChatUpdates,
  listChatMessages,
  markChatRead,
  reactToChatMessage,
  sendChatMessage,
  type ChatMessage
} from "@api/chatApi";
import { getApiErrorMessage } from "@api/client";
import { useAppToast } from "@hooks/useAppToast";
import { mergeChatMessages } from "@utils/chatText";

const POLL_MS = 4000;
const QUICK_EMOJI = ["👍", "✅", "🎉", "❤️", "😂", "👀"];

interface Options {
  channelId: string;
  /** A thread: its first message and replies. Without it, the channel's top-level messages. */
  threadRootId?: string;
  me: { id: string; name: string } | null;
}

/**
 * Loads a channel or a thread, keeps it fresh while the screen is open (the chat updates feed every
 * few seconds, so edits, reactions and reply counts show too), sends with an instant local copy,
 * and handles reactions, files and long-press actions.
 */
export function useChatConversation({ channelId, threadRootId, me }: Options) {
  const toast = useAppToast();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [pending, setPending] = useState<Set<string>>(new Set());
  const [failed, setFailed] = useState<Set<string>>(new Set());
  const since = useRef<string>(new Date().toISOString());

  const belongs = useCallback(
    (m: ChatMessage) => m.channelId === channelId && (threadRootId ? m.id === threadRootId || m.threadRootId === threadRootId : !m.threadRootId),
    [channelId, threadRootId]
  );

  const load = useCallback(async () => {
    setError(null);
    try {
      since.current = new Date(Date.now() - 2000).toISOString();
      if (threadRootId) {
        const d = await getChatThread(threadRootId);
        setMessages(mergeChatMessages([], [d.root, ...d.replies]));
        setHasMore(false);
      } else {
        const d = await listChatMessages(channelId, { limit: 50 });
        setMessages(mergeChatMessages([], d.messages));
        setHasMore(d.hasMore);
        const last = d.messages[d.messages.length - 1];
        if (last) markChatRead(channelId, last.id).catch(() => undefined);
      }
    } catch (e) {
      setError(getApiErrorMessage(e, "Could not load messages."));
    } finally {
      setLoading(false);
    }
  }, [channelId, threadRootId]);

  useEffect(() => {
    setLoading(true);
    setMessages([]);
    void load();
  }, [load]);

  // Fresh while the screen is in front.
  useFocusEffect(
    useCallback(() => {
      let stop = false;
      const tick = async () => {
        try {
          const d = await getChatUpdates(since.current);
          if (stop) return;
          since.current = d.now;
          const mine = d.messages.filter(belongs);
          if (mine.length) {
            setMessages(list => mergeChatMessages(list, mine));
            if (!threadRootId) markChatRead(channelId, mine[mine.length - 1].id).catch(() => undefined);
          }
        } catch {
          // Offline for a moment: the next tick tries again.
        }
      };
      const timer = setInterval(() => void tick(), POLL_MS);
      return () => {
        stop = true;
        clearInterval(timer);
      };
    }, [belongs, channelId, threadRootId])
  );

  const loadOlder = useCallback(async () => {
    if (threadRootId || !hasMore || loadingOlder || !messages.length) return;
    setLoadingOlder(true);
    try {
      const d = await listChatMessages(channelId, { before: messages[0].id, limit: 50 });
      setMessages(list => mergeChatMessages(list, d.messages));
      setHasMore(d.hasMore);
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not load older messages."));
    } finally {
      setLoadingOlder(false);
    }
  }, [channelId, threadRootId, hasMore, loadingOlder, messages, toast]);

  const deliver = useCallback(
    async (local: ChatMessage) => {
      setPending(s => new Set(s).add(local.id));
      setFailed(s => {
        const n = new Set(s);
        n.delete(local.id);
        return n;
      });
      try {
        const saved = await sendChatMessage(channelId, { body: local.body, threadRootId, clientMsgId: local.clientMsgId || undefined });
        setMessages(list => mergeChatMessages(list, [saved]));
      } catch (e) {
        setFailed(s => new Set(s).add(local.id));
        toast.error(getApiErrorMessage(e, "Message not sent."));
      } finally {
        setPending(s => {
          const n = new Set(s);
          n.delete(local.id);
          return n;
        });
      }
    },
    [channelId, threadRootId, toast]
  );

  const send = useCallback(
    (text: string) => {
      const key = `m-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const local: ChatMessage = {
        id: `local-${key}`,
        channelId,
        senderKind: "user",
        user: me ? { id: me.id, name: me.name } : null,
        bot: null,
        body: text,
        threadRootId: threadRootId ?? null,
        replyCount: 0,
        attachments: [],
        reactions: [],
        pinned: false,
        editedAt: null,
        deletedAt: null,
        createdAt: new Date().toISOString(),
        clientMsgId: key
      };
      setMessages(list => mergeChatMessages(list, [local]));
      void deliver(local);
    },
    [channelId, threadRootId, me, deliver]
  );

  const toggleReaction = useCallback(
    async (m: ChatMessage, emoji: string, mine: boolean) => {
      try {
        await reactToChatMessage(m.id, emoji, !mine);
        setMessages(list =>
          list.map(x => {
            if (x.id !== m.id) return x;
            const others = (x.reactions || []).filter(r => r.emoji !== emoji);
            const cur = (x.reactions || []).find(r => r.emoji === emoji);
            const count = (cur?.count || 0) + (mine ? -1 : 1);
            const next = count > 0 ? [...others, { emoji, count, mine: !mine }] : others;
            return { ...x, reactions: next };
          })
        );
      } catch (e) {
        toast.error(getApiErrorMessage(e, "Could not react."));
      }
    },
    [toast]
  );

  const openFile = useCallback(
    async (m: ChatMessage, attachmentId: string) => {
      try {
        const url = await getChatFileUrl(m.id, attachmentId);
        await Linking.openURL(url);
      } catch (e) {
        toast.error(getApiErrorMessage(e, "Could not open the file."));
      }
    },
    [toast]
  );

  /** Long press: quick reactions, and "Reply in thread" in a channel. */
  const showActions = useCallback(
    (m: ChatMessage, onReplyInThread?: (m: ChatMessage) => void) => {
      if (m.id.startsWith("local-") || m.deletedAt) return;
      const buttons = QUICK_EMOJI.slice(0, onReplyInThread ? 3 : 4).map(e => ({
        text: e,
        onPress: () => void toggleReaction(m, e, Boolean(m.reactions?.find(r => r.emoji === e)?.mine))
      }));
      Alert.alert("Message", undefined, [
        ...(onReplyInThread ? [{ text: "Reply in thread", onPress: () => onReplyInThread(m) }] : []),
        ...buttons,
        { text: "Cancel", style: "cancel" as const }
      ]);
    },
    [toggleReaction]
  );

  return {
    messages,
    loading,
    error,
    reload: load,
    hasMore,
    loadingOlder,
    loadOlder,
    send,
    retry: deliver,
    pending,
    failed,
    toggleReaction,
    openFile,
    showActions
  };
}
