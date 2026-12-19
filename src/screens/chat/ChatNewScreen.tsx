import React, { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { browseChatChannels, findChatPeople, joinChatChannel, openChatDirectMessage, type ChatChannel, type ChatPerson } from "@api/chatApi";
import { getApiErrorMessage } from "@api/client";
import { Avatar } from "@components/ui/Avatar";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { useAppTheme } from "@hooks/useAppTheme";
import { useAppToast } from "@hooks/useAppToast";
import { useAuth } from "@hooks/useAuth";
import { useDebouncedValue } from "@hooks/useDebouncedValue";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";

/** Start a direct message with someone, or find a channel to join. */
export const ChatNewScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { theme } = useAppTheme();
  const c = theme.colors;
  const toast = useAppToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { can } = usePermissions();
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const q = useDebouncedValue(search.trim(), 250);
  const canDm = can("chat.dm.start");
  const canBrowse = can("chat.channels.browse");

  const peopleQuery = useQuery({ queryKey: ["chat", "people", q], queryFn: () => findChatPeople(q), enabled: canDm });
  const channelsQuery = useQuery({ queryKey: ["chat", "browse", q], queryFn: () => browseChatChannels(q), enabled: canBrowse });
  const people = (peopleQuery.data ?? []).filter(p => p.id !== String(user?.id ?? ""));
  const channels = channelsQuery.data ?? [];

  const go = (ch: ChatChannel, title: string) => {
    void queryClient.invalidateQueries({ queryKey: ["chat", "channels"] });
    navigation.replace("ChatChannel", { channelId: ch.id, title });
  };

  const startDm = async (p: ChatPerson) => {
    setBusy(p.id);
    try {
      const ch = await openChatDirectMessage([p.id]);
      go(ch, p.name);
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not open the conversation."));
    } finally {
      setBusy(null);
    }
  };

  const openChannel = async (ch: ChatChannel) => {
    setBusy(ch.id);
    try {
      if (!ch.joined) await joinChatChannel(ch.id);
      go(ch, `#${ch.name}`);
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Could not join the channel."));
    } finally {
      setBusy(null);
    }
  };

  return (
    <ScreenLayout>
      <ScreenHeader title="New message" subtitle="Message a person or join a channel" />
      <View style={[styles.searchRow, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Ionicons name="search" size={18} color={c.textSecondary} />
        <TextInput
          autoFocus
          style={[styles.searchInput, { color: c.text }]}
          placeholder="Name, email or channel"
          placeholderTextColor={c.textSecondary}
          value={search}
          onChangeText={setSearch}
        />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.list}>
        {canDm ? (
          <>
            <Text style={[styles.section, { color: c.sectionLabel }]}>People</Text>
            {peopleQuery.isLoading ? <ActivityIndicator color={c.primary} /> : null}
            {!peopleQuery.isLoading && !people.length ? <Text style={[styles.none, { color: c.textSecondary }]}>No one found.</Text> : null}
            {people.map(p => (
              <Pressable key={p.id} onPress={() => void startDm(p)} disabled={busy != null} style={({ pressed }) => [styles.row, { backgroundColor: pressed ? c.chipInactiveBg : c.surface, borderColor: c.border }]}>
                <Avatar name={p.name || "?"} size={36} />
                <View style={styles.rowBody}>
                  <Text style={[styles.title, { color: c.text }]} numberOfLines={1}>
                    {p.name}
                  </Text>
                  {p.email ? (
                    <Text style={[styles.sub, { color: c.textSecondary }]} numberOfLines={1}>
                      {p.email}
                    </Text>
                  ) : null}
                </View>
                {busy === p.id ? <ActivityIndicator color={c.primary} /> : p.online ? <View style={[styles.online, { backgroundColor: c.success }]} /> : null}
              </Pressable>
            ))}
          </>
        ) : null}
        {canBrowse ? (
          <>
            <Text style={[styles.section, { color: c.sectionLabel }]}>Channels</Text>
            {channelsQuery.isLoading ? <ActivityIndicator color={c.primary} /> : null}
            {!channelsQuery.isLoading && !channels.length ? <Text style={[styles.none, { color: c.textSecondary }]}>No channels found.</Text> : null}
            {channels.map(ch => (
              <Pressable key={ch.id} onPress={() => void openChannel(ch)} disabled={busy != null} style={({ pressed }) => [styles.row, { backgroundColor: pressed ? c.chipInactiveBg : c.surface, borderColor: c.border }]}>
                <View style={[styles.hash, { backgroundColor: c.chipInactiveBg }]}>
                  <Ionicons name="chatbox-ellipses-outline" size={18} color={c.textSecondary} />
                </View>
                <View style={styles.rowBody}>
                  <Text style={[styles.title, { color: c.text }]} numberOfLines={1}>
                    #{ch.name}
                  </Text>
                  <Text style={[styles.sub, { color: c.textSecondary }]} numberOfLines={1}>
                    {[`${ch.memberCount ?? 0} people`, ch.topic].filter(Boolean).join(" · ")}
                  </Text>
                </View>
                {busy === ch.id ? (
                  <ActivityIndicator color={c.primary} />
                ) : (
                  <Text style={[styles.action, { color: ch.joined ? c.textSecondary : c.primary }]}>{ch.joined ? "Open" : "Join"}</Text>
                )}
              </Pressable>
            ))}
          </>
        ) : null}
      </ScrollView>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: 12, marginBottom: 8, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, height: 44 },
  searchInput: { flex: 1, fontSize: 15 },
  list: { paddingBottom: 40 },
  section: { fontSize: 12, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.6, marginHorizontal: 16, marginTop: 14, marginBottom: 6 },
  none: { marginHorizontal: 16, fontSize: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, marginHorizontal: 12, marginBottom: 6, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth },
  hash: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  rowBody: { flex: 1, minWidth: 0 },
  title: { fontSize: 15, fontWeight: "600" },
  sub: { fontSize: 13, marginTop: 1 },
  online: { width: 10, height: 10, borderRadius: 5 },
  action: { fontWeight: "700" }
});
