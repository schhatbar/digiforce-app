import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getBookingStatus } from "@api/salesApi";
import {
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationsListData
} from "@api/notificationsApi";
import { useAuth } from "@hooks/useAuth";
import { usePermissions } from "@hooks/usePermissions";
import { normalizeBookingStatus } from "@utils/bookingStatusUtils";

const NOTIFICATIONS_POLL_MS = 15_000;

export const NOTIFICATIONS_MINE_QUERY_KEY = ["notifications-mine"] as const;
export const BOOKING_STATUS_QUERY_KEY = ["sales-leads-booking-status"] as const;

export function useNotificationsInbox() {
  const { user } = useAuth();
  const { canViewLeads } = usePermissions();
  const queryClient = useQueryClient();
  const enabled = Boolean(user);

  const notificationsQuery = useQuery({
    queryKey: [...NOTIFICATIONS_MINE_QUERY_KEY, { limit: 100 }],
    queryFn: () => listMyNotifications({ page: 1, limit: 100 }),
    enabled,
    staleTime: 10_000,
    refetchInterval: enabled ? NOTIFICATIONS_POLL_MS : false,
    refetchOnWindowFocus: true
  });

  const bookingQuery = useQuery({
    queryKey: BOOKING_STATUS_QUERY_KEY,
    queryFn: getBookingStatus,
    enabled: enabled && canViewLeads,
    staleTime: 10_000,
    refetchInterval: enabled && canViewLeads ? NOTIFICATIONS_POLL_MS : false
  });

  const overdueItems = bookingQuery.data
    ? normalizeBookingStatus(bookingQuery.data, new Map()).actionableItems
    : [];

  const items = notificationsQuery.data?.items ?? [];
  const unreadFromItems = items.filter(n => !n.isRead).length;
  const unread = Math.max(notificationsQuery.data?.unread ?? 0, unreadFromItems);
  const badgeCount = unread + overdueItems.length;
  const hasInboxItems = items.length > 0 || overdueItems.length > 0;

  const markReadMutation = useMutation({
    mutationFn: markNotificationRead,
    onMutate: async id => {
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_MINE_QUERY_KEY });
      const snapshots = queryClient.getQueriesData({ queryKey: NOTIFICATIONS_MINE_QUERY_KEY });
      queryClient.setQueriesData(
        { queryKey: NOTIFICATIONS_MINE_QUERY_KEY },
        (old: NotificationsListData | undefined) => {
          if (!old || typeof old !== "object") return old;
          const wasUnread = (old.items || []).some(n => n._id === id && !n.isRead);
          return {
            ...old,
            items: (old.items || []).map(n => (n._id === id ? { ...n, isRead: true } : n)),
            unread: wasUnread ? Math.max(0, (old.unread || 0) - 1) : old.unread || 0
          };
        }
      );
      return { snapshots };
    },
    onError: (_err, _id, context) => {
      context?.snapshots?.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_MINE_QUERY_KEY });
    }
  });

  const markAllReadMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_MINE_QUERY_KEY });
      const snapshots = queryClient.getQueriesData({ queryKey: NOTIFICATIONS_MINE_QUERY_KEY });
      queryClient.setQueriesData(
        { queryKey: NOTIFICATIONS_MINE_QUERY_KEY },
        (old: NotificationsListData | undefined) => {
          if (!old || typeof old !== "object") return old;
          return {
            ...old,
            items: (old.items || []).map(n => ({ ...n, isRead: true })),
            unread: 0
          };
        }
      );
      return { snapshots };
    },
    onError: (_err, _vars, context) => {
      context?.snapshots?.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_MINE_QUERY_KEY });
    }
  });

  const refetchNotifications = notificationsQuery.refetch;
  const refetchBooking = bookingQuery.refetch;

  const refetch = useCallback(async () => {
    await Promise.all([
      refetchNotifications(),
      canViewLeads ? refetchBooking() : Promise.resolve()
    ]);
  }, [canViewLeads, refetchBooking, refetchNotifications]);

  return {
    items,
    unread,
    overdueItems,
    badgeCount,
    hasInboxItems,
    isLoading: notificationsQuery.isLoading && items.length === 0,
    refetch,
    markRead: (id: string) => markReadMutation.mutate(id),
    markAllRead: () => markAllReadMutation.mutate(),
    markAllPending: markAllReadMutation.isPending
  };
}
