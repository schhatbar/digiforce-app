import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { ChatMessage } from "@api/chatApi";
import { Avatar } from "@components/ui/Avatar";
import { useAppTheme } from "@hooks/useAppTheme";
import { chatFileSize, chatPlainText, chatSenderName, chatTime } from "@utils/chatText";

interface Props {
  message: ChatMessage;
  people: Map<string, string>;
  /** Same sender a moment ago: no name or picture. */
  grouped?: boolean;
  pending?: boolean;
  failed?: boolean;
  onOpenThread?: (m: ChatMessage) => void;
  onLongPress?: (m: ChatMessage) => void;
  onOpenFile?: (m: ChatMessage, attachmentId: string) => void;
  onToggleReaction?: (m: ChatMessage, emoji: string, mine: boolean) => void;
  onRetry?: (m: ChatMessage) => void;
}

/** One chat message: sender, time, text, files, reactions and the thread link. */
export const ChatMessageRow: React.FC<Props> = ({ message: m, people, grouped, pending, failed, onOpenThread, onLongPress, onOpenFile, onToggleReaction, onRetry }) => {
  const { theme } = useAppTheme();
  const c = theme.colors;
  const name = chatSenderName(m);
  const deleted = Boolean(m.deletedAt);
  const system = m.senderKind === "system";

  if (system) {
    return (
      <View style={styles.systemRow}>
        <Text style={[styles.systemText, { color: c.textSecondary }]}>{chatPlainText(m.body, people)}</Text>
      </View>
    );
  }

  return (
    <Pressable
      onLongPress={() => onLongPress?.(m)}
      delayLongPress={300}
      style={({ pressed }) => [styles.row, grouped && styles.rowGrouped, pressed && { backgroundColor: c.chipInactiveBg }]}
      accessibilityHint="Long press for actions"
    >
      <View style={styles.avatarCol}>{grouped ? null : <Avatar name={name} size={36} />}</View>
      <View style={styles.body}>
        {grouped ? null : (
          <View style={styles.head}>
            <Text style={[styles.name, { color: c.text }]} numberOfLines={1}>
              {name}
            </Text>
            {m.senderKind === "bot" ? <Text style={[styles.appTag, { color: c.primary, borderColor: c.primary }]}>APP</Text> : null}
            <Text style={[styles.time, { color: c.textSecondary }]}>{chatTime(m.createdAt)}</Text>
          </View>
        )}
        {deleted ? (
          <Text style={[styles.text, styles.deleted, { color: c.textSecondary }]}>This message was deleted.</Text>
        ) : m.body ? (
          <Text style={[styles.text, { color: c.text }, pending && { opacity: 0.6 }]} selectable>
            {chatPlainText(m.body, people)}
            {m.editedAt ? <Text style={{ color: c.textSecondary }}> (edited)</Text> : null}
          </Text>
        ) : null}
        {m.card && !deleted ? (
          <View style={[styles.card, { borderColor: c.border, backgroundColor: c.surface }]}>
            {m.card.title ? <Text style={[styles.cardTitle, { color: c.text }]}>{m.card.title}</Text> : null}
            {m.card.text ? <Text style={{ color: c.textSecondary }}>{chatPlainText(m.card.text, people)}</Text> : null}
          </View>
        ) : null}
        {m.call ? (
          <Text style={[styles.callLine, { color: c.textSecondary }]}>
            <Ionicons name="call-outline" size={13} /> {m.call.status === "live" ? "Call in progress (join on the computer)" : "Call finished"}
          </Text>
        ) : null}
        {(m.attachments || []).map(a => (
          <Pressable key={a.id} onPress={() => onOpenFile?.(m, a.id)} style={[styles.file, { borderColor: c.border, backgroundColor: c.surface }]}>
            <Ionicons name={a.mimeType?.startsWith("image/") ? "image-outline" : "document-outline"} size={18} color={c.primary} />
            <Text style={[styles.fileName, { color: c.text }]} numberOfLines={1}>
              {a.name}
            </Text>
            <Text style={{ color: c.textSecondary, fontSize: 12 }}>{chatFileSize(a.size)}</Text>
          </Pressable>
        ))}
        {m.reactions?.length ? (
          <View style={styles.reactions}>
            {m.reactions.map(r => (
              <Pressable
                key={r.emoji}
                onPress={() => onToggleReaction?.(m, r.emoji, r.mine)}
                style={[styles.reaction, { borderColor: r.mine ? c.primary : c.border, backgroundColor: r.mine ? c.primaryLight : c.surface }]}
                accessibilityLabel={`${r.emoji} ${r.count}`}
              >
                <Text style={{ fontSize: 13, color: c.text }}>
                  {r.emoji} {r.count}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        {m.replyCount > 0 && onOpenThread ? (
          <Pressable onPress={() => onOpenThread(m)} style={styles.threadLink} hitSlop={6}>
            <Text style={[styles.threadText, { color: c.link }]}>
              {m.replyCount} {m.replyCount === 1 ? "reply" : "replies"}
            </Text>
          </Pressable>
        ) : null}
        {failed ? (
          <Pressable onPress={() => onRetry?.(m)} hitSlop={6}>
            <Text style={{ color: c.error, fontSize: 12, marginTop: 2 }}>Not sent. Tap to try again.</Text>
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", paddingHorizontal: 12, paddingTop: 10, paddingBottom: 2 },
  rowGrouped: { paddingTop: 2 },
  avatarCol: { width: 44 },
  body: { flex: 1, minWidth: 0 },
  head: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 2 },
  name: { fontWeight: "700", fontSize: 15, flexShrink: 1 },
  appTag: { fontSize: 10, fontWeight: "700", borderWidth: 1, borderRadius: 4, paddingHorizontal: 4 },
  time: { fontSize: 12 },
  text: { fontSize: 15, lineHeight: 21 },
  deleted: { fontStyle: "italic" },
  card: { borderWidth: 1, borderRadius: 10, padding: 10, marginTop: 6, gap: 4 },
  cardTitle: { fontWeight: "700" },
  callLine: { fontSize: 13, marginTop: 4 },
  file: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, marginTop: 6 },
  fileName: { flex: 1, fontSize: 14 },
  reactions: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 6 },
  reaction: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  threadLink: { marginTop: 4, alignSelf: "flex-start" },
  threadText: { fontWeight: "600", fontSize: 13 },
  systemRow: { paddingHorizontal: 16, paddingVertical: 6, alignItems: "center" },
  systemText: { fontSize: 13, textAlign: "center" }
});
