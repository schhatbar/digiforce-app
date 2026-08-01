import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { DigiForceLogo } from "@components/ui/DigiForceLogo";
import { useAppTheme } from "@hooks/useAppTheme";

interface HomeStatusCardProps {
  title: string;
  subtitle: string;
  onPress?: () => void;
}

export const HomeStatusCard: React.FC<HomeStatusCardProps> = ({
  title,
  subtitle,
  onPress
}) => {
  const { theme } = useAppTheme();

  const content = (
    <View style={styles.row}>
      <View
        style={[
          styles.logoWrap,
          {
            backgroundColor: theme.colors.primaryLight,
            borderColor: theme.colors.clayHighlight
          }
        ]}
      >
        <DigiForceLogo size={36} />
      </View>
      <View style={styles.body}>
        <Text style={[styles.title, { color: theme.colors.text }]} numberOfLines={1}>
          {title}
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.warning }]} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
      {onPress != null ? (
        <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
      ) : null}
    </View>
  );

  const cardStyle = [
    styles.card,
    {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.clayHighlight,
      ...theme.shadow.clay
    }
  ];

  if (onPress == null) {
    return <View style={cardStyle}>{content}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [cardStyle, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 999,
    borderTopWidth: 1.5,
    borderLeftWidth: 0.5,
    borderRightWidth: 0.5,
    borderBottomWidth: 0,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.94
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  logoWrap: {
    width: 44,
    height: 44,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderTopWidth: 1
  },
  body: {
    flex: 1,
    minWidth: 0
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 2
  },
  subtitle: {
    fontSize: 13,
    fontWeight: "600"
  }
});
