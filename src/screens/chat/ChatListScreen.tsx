import React, { useCallback, useMemo, useState } from "react";
import { Pressable, RefreshControl, SectionList, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import { listChatChannels, type ChatChannel } from "@api/chatApi";
import { Avatar } from "@components/ui/Avatar";
import { EmptyState } from "@components/ui/EmptyState";
import { ErrorState } from "@components/ui/ErrorState";
import { FloatingActionButton } from "@components/ui/FloatingActionButton";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { useAppTheme } from "@hooks/useAppTheme";
import { useLayoutInsets, useNavigationBottomPadding } from "@hooks/useLayoutInsets";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import { chatDayLabel, chatTime } from "@utils/chatText";

function lastLabel(at?: string | null): string {
  if (!at) return "";
  const day = chatDayLabel(at);
  return day === "Today" ? chatTime(at) : day;
}

/** Chat home: channels and direct messages with unread counts, newest first. */
export const ChatListScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { theme } = useAppTheme();
  const c = theme.colors;
  const { can } = usePermissions();
  const { fabBottom } = useLayoutInsets();
  const bottom = useNavigationBottomPadding({ fab: true });
  const [search, setSearch] = useState("");

  const { data, isLoading, isError, isRefetching, refetch } = useQuery({
    queryKey: ["chat", "channels"],
    queryFn: listChatChannels,
    refetchInterval: 10000
  });

  // Back from a channel: counts are fresh again.
  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch])
  );

  const sections = useMemo(() => {
    const q = search.trim().toLowerCase();
    const match = (ch: ChatChannel) => !q || ch.name.toLowerCase().includes(q);
    const out = [
      { key: "channels", title: "Channels", data: (data?.channels ?? []).filter(match) },
      { key: "dms", title: "Direct messages", data: (data?.directMessages ?? []).filter(match) }
    ];
    return out.filter(s => s.data.length);
  }, [data, search]);

  if (isLoading && !data) {
    return (
      <ScreenLayout edges={["top", "left", "right"]}>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }
  if (isError && !data) {
    return (
      <ScreenLayout edges={["top", "left", "right"]}>
        <ErrorState message="Could not load your chats." onRetry={() => void refetch()} />
      </ScreenLayout>
    );
  }

  const totals = data?.totals;
  return (
    <ScreenLayout>
      <View style={[styles.flex, { backgroundColor: c.background }]}>
        <ScreenHeader
          title="Chat"
          subtitle={totals?.unread ? `${totals.unread} unread${totals.mentions ? ` · ${totals.mentions} for you` : ""}` : "Channels and direct messages"}
          icon="chatbubbles-outline"
        />
        <View style={[styles.searchRow, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Ionicons name="search" size={18} color={c.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: c.text }]}
            placeholder="Find a channel or person"
            placeholderTextColor={c.textSecondary}
            value={search}
            onChangeText={setSearch}
          />
        </View>
        <SectionList
          sections={sections}
          keyExtractor={item => item.id}
          stickySectionHeadersEnabled={false}
          contentContainerStyle={{ paddingBottom: bottom }}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={c.primary} />}
          renderSectionHeader={({ section }) => <Text style={[styles.section, { color: c.sectionLabel }]}>{section.title}</Text>}
          renderItem={({ item }) => {
            const dm = item.type === "dm" || item.type === "group_dm";
            const unread = !item.muted && (item.unread ?? 0) > 0;
            const other = dm ? item.members?.[0] : undefined;
            return (
              <Pressable
                onPress={() => navigation.navigate("ChatChannel", { channelId: item.id, title: dm ? item.name : `#${item.name}` })}
                style={({ pressed }) => [styles.row, { backgroundColor: pressed ? c.chipInactiveBg : c.surface, borderColor: c.border }]}
                accessibilityRole="button"
                accessibilityLabel={`${dm ? item.name : `channel ${item.name}`}${unread ? `, ${item.unread} unread` : ""}`}
              >
                {dm ? (
                  <View>
                    <Avatar name={item.name || "?"} size={36} />
                    {item.type === "dm" && other ? (
                      <View style={[styles.dot, { backgroundColor: other.online ? c.success : c.border, borderColor: c.surface }]} />
                    ) : null}
                  </View>
                ) : (
                  <View style={[styles.hash, { backgroundColor: c.chipInactiveBg }]}>
                    <Ionicons name={item.type === "private" ? "lock-closed-outline" : "chatbox-ellipses-outline"} size={18} color={c.textSecondary} />
                  </View>
                )}
                <View style={styles.rowBody}>
                  <Text style={[styles.rowTitle, { color: c.text, fontWeight: unread ? "800" : "600" }]} numberOfLines={1}>
                    {dm ? item.name : `#${item.name}`}
                  </Text>
                  {item.topic ? (
                    <Text style={[styles.rowSub, { color: c.textSecondary }]} numberOfLines={1}>
                      {item.topic}
                    </Text>
                  ) : null}
                </View>
                <View style={styles.rowRight}>
                  <Text style={[styles.rowTime, { color: c.textSecondary }]}>{lastLabel(item.lastMessageAt)}</Text>
                  {unread ? (
                    <View style={[styles.badge, { backgroundColor: item.mentions ? c.error : c.primary }]}>
                      <Text style={styles.badgeText}>{(item.unread ?? 0) > 99 ? "99+" : item.unread}</Text>
                    </View>
                  ) : item.muted ? (
                    <Ionicons name="notifications-off-outline" size={14} color={c.textSecondary} />
                  ) : null}
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <EmptyState title={search ? "Nothing matches" : "No chats yet"} message={search ? "Try another name." : "Start a direct message or join a channel with the button below."} />
          }
        />
      </View>
      {can("chat.dm.start") || can("chat.channels.browse") ? (
        <FloatingActionButton label="New message" icon="create-outline" bottom={fabBottom} onPress={() => navigation.navigate("ChatNew")} />
      ) : null}
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: 12, marginBottom: 8, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, height: 44 },
  searchInput: { flex: 1, fontSize: 15 },
  section: { fontSize: 12, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.6, marginHorizontal: 16, marginTop: 14, marginBottom: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, marginHorizontal: 12, marginBottom: 6, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth },
  hash: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  dot: { position: "absolute", right: -1, bottom: -1, width: 11, height: 11, borderRadius: 6, borderWidth: 2 },
  rowBody: { flex: 1, minWidth: 0 },
  rowTitle: { fontSize: 15 },
  rowSub: { fontSize: 13, marginTop: 1 },
  rowRight: { alignItems: "flex-end", gap: 4 },
  rowTime: { fontSize: 12 },
  badge: { minWidth: 22, height: 20, borderRadius: 10, paddingHorizontal: 6, alignItems: "center", justifyContent: "center" },
  badgeText: { color: "#fff", fontSize: 12, fontWeight: "700" }
});
