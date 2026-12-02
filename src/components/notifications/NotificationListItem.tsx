import React from "react";
import type { AppNotification } from "@api/notificationsApi";
import { NotificationInboxRow } from "@components/notifications/NotificationInboxRow";
import { getNotificationInboxTarget } from "@utils/notificationNavigation";

interface NotificationListItemProps {
  notification: AppNotification;
  onOpen: (notification: AppNotification) => void;
  onMarkRead: (id: string) => void;
}

export const NotificationListItem: React.FC<NotificationListItemProps> = ({
  notification,
  onOpen,
  onMarkRead
}) => {
  const unread = !notification.isRead;
  const canOpen = getNotificationInboxTarget(notification) != null;
  return (
    <NotificationInboxRow
      title={notification.title}
      body={notification.body}
      unread={unread}
      onPress={() => onOpen(notification)}
      onLongPress={unread ? () => onMarkRead(notification._id) : undefined}
      accessibilityHint={
        unread
          ? canOpen
            ? "Opens the related screen and marks as read. Long press to mark as read only."
            : "Marks as read"
          : canOpen
            ? "Opens the related screen"
            : undefined
      }
    />
  );
};
