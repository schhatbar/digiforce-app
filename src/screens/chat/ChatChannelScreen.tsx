import React, { useMemo } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import { getChatChannel, type ChatMessage } from "@api/chatApi";
import { ChatComposer } from "@components/chat/ChatComposer";
import { ChatMessageRow } from "@components/chat/ChatMessageRow";
import { ErrorState } from "@components/ui/ErrorState";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { useAppTheme } from "@hooks/useAppTheme";
import { useAuth } from "@hooks/useAuth";
import { useChatConversation } from "@hooks/useChatConversation";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import { chatChannelTitle, chatDayLabel, chatPeopleMap, chatSameGroup } from "@utils/chatText";

type Row = { kind: "day"; id: string; label: string } | { kind: "msg"; id: string; m: ChatMessage; grouped: boolean };

/** One channel or direct message: messages (newest at the bottom), threads, and the message box. */
export const ChatChannelScreen: React.FC = () => {
  const { channelId, title } = useRoute<RouteProp<RootStackParamList, "ChatChannel">>().params;
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { theme } = useAppTheme();
  const c = theme.colors;
  const { user } = useAuth();
  const { can } = usePermissions();
  const me = user ? { id: String(user.id), name: user.name || "" } : null;

  const channelQuery = useQuery({ queryKey: ["chat", "channel", channelId], queryFn: () => getChatChannel(channelId) });
  const channel = channelQuery.data;
  const convo = useChatConversation({ channelId, me });
  const people = useMemo(() => chatPeopleMap(channel?.members, convo.messages), [channel?.members, convo.messages]);

  // Inverted list: newest first, with a day label after each day's last (oldest) message.
  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [];
    const list = convo.messages;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const m = list[i];
      const prev = list[i - 1];
      const newDay = !prev || chatDayLabel(prev.createdAt) !== chatDayLabel(m.createdAt);
      out.push({ kind: "msg", id: m.id, m, grouped: !newDay && chatSameGroup(prev, m) });
      if (newDay) out.push({ kind: "day", id: `day-${m.id}`, label: chatDayLabel(m.createdAt) });
    }
    return out;
  }, [convo.messages]);

  const openThread = (m: ChatMessage) => navigation.navigate("ChatThread", { channelId, rootId: m.id, title: chatChannelTitle(channel) });
  const archived = Boolean(channel?.archivedAt);
  const canSend = can("chat.messages.send") && !archived;
  const heading = channel ? chatChannelTitle(channel) : title || "Chat";
  const sub = channel
    ? channel.type === "dm" || channel.type === "group_dm"
      ? channel.members?.filter(p => p.id !== me?.id).some(p => p.online)
        ? "Online"
        : "Direct message"
      : `${channel.memberCount ?? 0} ${channel.memberCount === 1 ? "person" : "people"}${channel.topic ? ` · ${channel.topic}` : ""}`
    : undefined;

  if (convo.loading && !convo.messages.length) {
    return (
      <ScreenLayout>
        <ScreenHeader title={heading} />
        <LoadingSpinner />
      </ScreenLayout>
    );
  }
  if (convo.error && !convo.messages.length) {
    return (
      <ScreenLayout>
        <ScreenHeader title={heading} />
        <ErrorState message={convo.error} onRetry={() => void convo.reload()} />
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout edges={["left", "right", "bottom"]}>
      <KeyboardAvoidingView style={[styles.flex, { backgroundColor: c.background }]} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScreenHeader title={heading} subtitle={sub} />
        <FlatList
          inverted
          data={rows}
          keyExtractor={r => r.id}
          onEndReached={() => void convo.loadOlder()}
          onEndReachedThreshold={0.3}
          ListFooterComponent={convo.loadingOlder ? <ActivityIndicator style={styles.older} color={c.primary} /> : null}
          renderItem={({ item }) =>
            item.kind === "day" ? (
              <View style={styles.dayRow}>
                <View style={[styles.dayLine, { backgroundColor: c.border }]} />
                <Text style={[styles.dayText, { color: c.textSecondary }]}>{item.label}</Text>
                <View style={[styles.dayLine, { backgroundColor: c.border }]} />
              </View>
            ) : (
              <ChatMessageRow
                message={item.m}
                people={people}
                grouped={item.grouped}
                pending={convo.pending.has(item.m.id)}
                failed={convo.failed.has(item.m.id)}
                onOpenThread={openThread}
                onLongPress={m => convo.showActions(m, canSend ? openThread : undefined)}
                onOpenFile={(m, a) => void convo.openFile(m, a)}
                onToggleReaction={(m, e, mine) => void convo.toggleReaction(m, e, mine)}
                onRetry={m => void convo.retry(m)}
              />
            )
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={{ color: c.textSecondary }}>No messages yet. Say hello.</Text>
            </View>
          }
        />
        {canSend ? (
          <ChatComposer placeholder={`Message ${heading}`} onSend={convo.send} />
        ) : (
          <Pressable style={[styles.readOnly, { borderTopColor: c.border, backgroundColor: c.surface }]}>
            <Text style={{ color: c.textSecondary }}>{archived ? "This channel is archived." : "You can read this chat but not send messages."}</Text>
          </Pressable>
        )}
      </KeyboardAvoidingView>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  older: { marginVertical: 12 },
  dayRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, marginVertical: 10 },
  dayLine: { flex: 1, height: StyleSheet.hairlineWidth },
  dayText: { fontSize: 12, fontWeight: "600" },
  empty: { padding: 32, alignItems: "center", transform: [{ scaleY: -1 }] },
  readOnly: { padding: 14, alignItems: "center", borderTopWidth: StyleSheet.hairlineWidth }
});
