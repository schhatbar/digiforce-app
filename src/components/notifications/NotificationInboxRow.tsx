import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAppTheme } from "@hooks/useAppTheme";

interface NotificationInboxRowProps {
  title: string;
  body?: string | null;
  unread?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  onLongPress?: () => void;
  accessibilityHint?: string;
}

/** One row in the grouped notifications list (bell + unread dot + chevron). */
export const NotificationInboxRow: React.FC<NotificationInboxRowProps> = ({
  title,
  body,
  unread = false,
  icon = "notifications-outline",
  onPress,
  onLongPress,
  accessibilityHint
}) => {
  const { theme } = useAppTheme();

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={`${unread ? "Unread. " : "Read. "}${title}`}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.iconWrap}>
        <View style={[styles.iconCircle, { backgroundColor: theme.colors.pastelBlue }]}>
          <Ionicons name={icon} size={20} color={theme.colors.primaryDark} />
        </View>
        {unread ? <View style={styles.unreadDot} /> : null}
      </View>
      <View style={styles.textCol}>
        <Text style={[styles.title, { color: theme.colors.text }]} numberOfLines={2}>
          {title}
        </Text>
        {body ? (
          <Text style={[styles.body, { color: theme.colors.textSecondary }]} numberOfLines={2}>
            {body}
          </Text>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={theme.colors.sectionLabel} />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    backgroundColor: "#FFFFFF"
  },
  pressed: {
    backgroundColor: "#F8FAFC"
  },
  iconWrap: {
    width: 44,
    height: 44
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center"
  },
  unreadDot: {
    position: "absolute",
    top: 1,
    left: 1,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#2563EB",
    borderWidth: 2,
    borderColor: "#FFFFFF"
  },
  textCol: {
    flex: 1,
    minWidth: 0
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 20
  },
  body: {
    marginTop: 3,
    fontSize: 13,
    lineHeight: 18
  }
});
