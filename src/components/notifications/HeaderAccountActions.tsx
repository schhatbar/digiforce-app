import React, { useCallback } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "@hooks/useAppTheme";
import { useNotificationsInbox } from "@hooks/useNotificationsInbox";
import { navigateToNotificationsList, navigateToProfileTab } from "@utils/notificationNavigation";

interface HeaderAccountActionsProps {
  /** Home clay buttons vs compact header icons. Do not use on inner list/detail screens. */
  variant?: "home" | "header";
  showProfile?: boolean;
  onProfilePress?: () => void;
}

export const HeaderAccountActions: React.FC<HeaderAccountActionsProps> = ({
  variant = "header",
  showProfile = true,
  onProfilePress
}) => {
  const { theme } = useAppTheme();
  const {
    badgeCount,
    hasInboxItems,
    refetch
  } = useNotificationsInbox();
  const isHome = variant === "home";
  const badgeLabel = badgeCount > 99 ? "99+" : String(badgeCount);
  const showCount = badgeCount > 0;
  const showDot = !showCount && hasInboxItems;

  const handleOpen = useCallback(() => {
    void refetch();
    navigateToNotificationsList();
  }, [refetch]);

  const handleProfile = useCallback(() => {
    if (onProfilePress) {
      onProfilePress();
      return;
    }
    navigateToProfileTab();
  }, [onProfilePress]);

  const iconBtnStyle = [
    styles.iconBtn,
    isHome
      ? {
          width: 44,
          height: 44,
          borderRadius: 22,
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.clayHighlight,
          borderTopWidth: 1.5,
          borderLeftWidth: 0.5,
          borderRightWidth: 0.5,
          borderBottomWidth: 0,
          ...theme.shadow.clay
        }
      : {
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: theme.colors.chipInactiveBg,
          borderColor: theme.colors.border,
          borderWidth: StyleSheet.hairlineWidth
        }
  ];

  return (
    <View style={styles.cluster}>
      <View style={styles.bellWrap}>
        <Pressable
          onPress={handleOpen}
          accessibilityRole="button"
          accessibilityLabel={
            showCount
              ? `Notifications, ${badgeCount} unread`
              : showDot
                ? "Notifications, inbox has items"
                : "Notifications"
          }
          hitSlop={8}
          style={({ pressed }) => [iconBtnStyle, pressed && styles.pressed]}
        >
          <Ionicons
            name={showCount ? "notifications" : "notifications-outline"}
            size={isHome ? 22 : 20}
            color={showCount ? "#DC2626" : theme.colors.text}
          />
        </Pressable>
        {showCount ? (
          <View
            style={[styles.badge, { backgroundColor: "#DC2626", borderColor: theme.colors.surface }]}
            pointerEvents="none"
          >
            <Text style={styles.badgeText}>{badgeLabel}</Text>
          </View>
        ) : showDot ? (
          <View
            style={[styles.dot, { backgroundColor: "#DC2626", borderColor: theme.colors.surface }]}
            pointerEvents="none"
            accessibilityElementsHidden
          />
        ) : null}
      </View>

      {showProfile ? (
        <Pressable
          onPress={handleProfile}
          accessibilityRole="button"
          accessibilityLabel="Open profile"
          hitSlop={8}
          style={({ pressed }) => [iconBtnStyle, pressed && styles.pressed]}
        >
          <Ionicons
            name="person-circle-outline"
            size={isHome ? 24 : 22}
            color={theme.colors.text}
          />
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  cluster: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    overflow: "visible",
    zIndex: 2
  },
  bellWrap: {
    position: "relative",
    overflow: "visible",
    zIndex: 3,
    paddingTop: 4,
    paddingRight: 6
  },
  iconBtn: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible"
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.94
  },
  badge: {
    position: "absolute",
    top: 0,
    right: 0,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 4,
    elevation: 6
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800"
  },
  dot: {
    position: "absolute",
    top: 2,
    right: 2,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    zIndex: 4,
    elevation: 6
  }
});
