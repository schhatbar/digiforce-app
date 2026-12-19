import React, { useMemo } from "react";
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, Text, View } from "react-native";
import { RouteProp, useRoute } from "@react-navigation/native";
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
import { chatPeopleMap, chatSameGroup } from "@utils/chatText";

/** A thread: the first message, its replies, and a reply box. */
export const ChatThreadScreen: React.FC = () => {
  const { channelId, rootId, title } = useRoute<RouteProp<RootStackParamList, "ChatThread">>().params;
  const { theme } = useAppTheme();
  const c = theme.colors;
  const { user } = useAuth();
  const { can } = usePermissions();
  const me = user ? { id: String(user.id), name: user.name || "" } : null;
  const convo = useChatConversation({ channelId, threadRootId: rootId, me });
  const people = useMemo(() => chatPeopleMap([], convo.messages), [convo.messages]);
  const root = convo.messages.find(m => m.id === rootId);
  const replies = convo.messages.filter(m => m.id !== rootId);

  if (convo.loading && !convo.messages.length) {
    return (
      <ScreenLayout>
        <ScreenHeader title="Thread" subtitle={title} />
        <LoadingSpinner />
      </ScreenLayout>
    );
  }
  if (convo.error && !convo.messages.length) {
    return (
      <ScreenLayout>
        <ScreenHeader title="Thread" subtitle={title} />
        <ErrorState message={convo.error} onRetry={() => void convo.reload()} />
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout edges={["left", "right", "bottom"]}>
      <KeyboardAvoidingView style={[styles.flex, { backgroundColor: c.background }]} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScreenHeader title="Thread" subtitle={title} />
        <FlatList
          data={replies}
          keyExtractor={m => m.id}
          ListHeaderComponent={
            root ? (
              <View style={[styles.root, { borderBottomColor: c.border }]}>
                <ChatMessageRow message={root} people={people} onOpenFile={(m, a) => void convo.openFile(m, a)} onToggleReaction={(m, e, mine) => void convo.toggleReaction(m, e, mine)} onLongPress={m => convo.showActions(m)} />
                <Text style={[styles.count, { color: c.textSecondary }]}>
                  {replies.length} {replies.length === 1 ? "reply" : "replies"}
                </Text>
              </View>
            ) : null
          }
          renderItem={({ item, index }) => (
            <ChatMessageRow
              message={item}
              people={people}
              grouped={chatSameGroup(replies[index - 1], item)}
              pending={convo.pending.has(item.id)}
              failed={convo.failed.has(item.id)}
              onLongPress={m => convo.showActions(m)}
              onOpenFile={(m, a) => void convo.openFile(m, a)}
              onToggleReaction={(m, e, mine) => void convo.toggleReaction(m, e, mine)}
              onRetry={m => void convo.retry(m)}
            />
          )}
        />
        {can("chat.messages.send") ? <ChatComposer placeholder="Reply in thread" onSend={convo.send} /> : null}
      </KeyboardAvoidingView>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: { borderBottomWidth: StyleSheet.hairlineWidth, paddingBottom: 8, marginBottom: 4 },
  count: { fontSize: 12, fontWeight: "600", marginLeft: 56, marginTop: 4 }
});
