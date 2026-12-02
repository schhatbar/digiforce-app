import React, { useCallback, useMemo } from "react";
import { Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import type { AppNotification } from "@api/notificationsApi";
import { NotificationInboxRow } from "@components/notifications/NotificationInboxRow";
import { NotificationListItem } from "@components/notifications/NotificationListItem";
import { EmptyState } from "@components/ui/EmptyState";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ScreenFlatList } from "@components/ui/ScreenFlatList";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { useAppTheme } from "@hooks/useAppTheme";
import { useAppToast } from "@hooks/useAppToast";
import { useNotificationsInbox } from "@hooks/useNotificationsInbox";
import {
  bookingOverdueNavigationTarget,
  type BookingOverdueItem
} from "@utils/bookingStatusUtils";
import {
  getNotificationInboxTarget,
  navigateInboxTarget
} from "@utils/notificationNavigation";
import { groupItemsByNotificationDay } from "@utils/notificationGroups";

type InboxSection =
  | { id: string; label: string; kind: "overdue"; overdue: BookingOverdueItem[] }
  | { id: string; label: string; kind: "alerts"; alerts: AppNotification[] };

function formatOverdueBody(item: BookingOverdueItem): string {
  const source = item.source === "followUp" ? "Follow-up task" : "Lead follow-up";
  if (!item.followUpAt) return `${source} is overdue`;
  const due = new Date(item.followUpAt);
  if (Number.isNaN(due.getTime())) return `${source} is overdue`;
  const label = due.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
  return `${source} · due ${label}`;
}

export const NotificationsListScreen: React.FC = () => {
  const { theme } = useAppTheme();
  const toast = useAppToast();
  const { items, unread, overdueItems, isLoading, refetch, markRead, markAllRead, markAllPending } =
    useNotificationsInbox();

  const sections = useMemo((): InboxSection[] => {
    const next: InboxSection[] = [];
    if (overdueItems.length > 0) {
      next.push({ id: "overdue", label: "Overdue", kind: "overdue", overdue: overdueItems });
    }
    groupItemsByNotificationDay(items, n => n.createdAt).forEach(group => {
      next.push({
        id: group.id,
        label: group.label,
        kind: "alerts",
        alerts: group.items
      });
    });
    return next;
  }, [items, overdueItems]);

  const handleOpen = useCallback(
    (n: AppNotification) => {
      if (!n.isRead) markRead(n._id);
      const target = getNotificationInboxTarget(n);
      if (target) navigateInboxTarget(target);
    },
    [markRead]
  );

  const handleMarkRead = useCallback(
    (id: string) => {
      markRead(id);
      toast.success("Marked as read");
    },
    [markRead, toast]
  );

  const handleMarkAll = useCallback(() => {
    if (unread < 1) return;
    markAllRead();
    toast.success("All notifications marked read");
  }, [markAllRead, toast, unread]);

  const renderSection = useCallback(
    ({ item }: { item: InboxSection }) => {
      const rows =
        item.kind === "overdue"
          ? item.overdue.map((row, index) => (
              <View key={row.key}>
                {index > 0 ? (
                  <View style={[styles.separator, { backgroundColor: theme.colors.border }]} />
                ) : null}
                <NotificationInboxRow
                  title={row.companyName}
                  body={formatOverdueBody(row)}
                  unread
                  icon="alert-circle-outline"
                  onPress={() => {
                    const target = bookingOverdueNavigationTarget(row);
                    if (target) navigateInboxTarget(target);
                  }}
                />
              </View>
            ))
          : item.alerts.map((row, index) => (
              <View key={row._id}>
                {index > 0 ? (
                  <View style={[styles.separator, { backgroundColor: theme.colors.border }]} />
                ) : null}
                <NotificationListItem
                  notification={row}
                  onOpen={handleOpen}
                  onMarkRead={handleMarkRead}
                />
              </View>
            ));

      return (
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: theme.colors.text }]}>{item.label}</Text>
          <View
            style={[
              styles.card,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                ...theme.shadow.card
              }
            ]}
          >
            {rows}
          </View>
        </View>
      );
    },
    [handleMarkRead, handleOpen, theme]
  );

  return (
    <ScreenLayout>
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <ScreenHeader
          title="Notifications"
          right={
            unread > 0 ? (
              <Pressable
                onPress={handleMarkAll}
                disabled={markAllPending}
                accessibilityRole="button"
                accessibilityLabel="Mark all as read"
                hitSlop={6}
              >
                <Text style={[styles.markAll, { color: theme.colors.primary }]}>
                  {markAllPending ? "Saving…" : "Mark all"}
                </Text>
              </Pressable>
            ) : undefined
          }
        />

        <ScreenFlatList
          data={sections}
          keyExtractor={section => section.id}
          contentContainerStyle={styles.list}
          renderItem={renderSection}
          refreshControl={
            <RefreshControl
              refreshing={false}
              onRefresh={() => void refetch()}
              tintColor={theme.colors.primary}
            />
          }
          ListEmptyComponent={
            isLoading ? (
              <LoadingSpinner />
            ) : (
              <EmptyState
                title="No notifications yet"
                message="New alerts will show here. Tap the bell beside your profile anytime."
              />
            )
          }
        />
      </View>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  markAll: {
    fontSize: 14,
    fontWeight: "700",
    textAlign: "right"
  },
  list: {
    paddingHorizontal: 16,
    paddingTop: 4,
    flexGrow: 1
  },
  section: {
    marginBottom: 8
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: "700",
    marginTop: 12,
    marginBottom: 10,
    marginLeft: 4
  },
  card: {
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 70
  }
});
