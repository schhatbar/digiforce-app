import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { displayText } from "@utils/displayValue";
import { theme } from "@theme/theme";

interface KpiCardProps {
  label: string;
  value: unknown;
  subtitle?: string;
  accent?: string;
  tint?: string;
  onPress?: () => void;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  subtitle,
  accent = theme.colors.primaryDark,
  tint,
  onPress
}) => {
  const cardStyle = [
    styles.card,
    tint != null
      ? {
          borderTopWidth: 3,
          borderTopColor: tint,
          backgroundColor: `${tint}0A`
        }
      : null
  ];

  const content = (
    <View style={cardStyle}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, { color: accent }]}>{displayText(value, "0")}</Text>
      {subtitle ? <Text style={styles.subtitle}>{displayText(subtitle)}</Text> : null}
    </View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [styles.wrap, pressed && styles.pressed]}>
        {content}
      </Pressable>
    );
  }

  return <View style={styles.wrap}>{content}</View>;
};

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    flexBasis: 0,
    alignSelf: "stretch"
  },
  pressed: {
    opacity: 0.9
  },
  card: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing(3),
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 2
  },
  label: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.4
  },
  value: {
    marginTop: theme.spacing(1),
    fontSize: 26,
    fontWeight: "800"
  },
  subtitle: {
    marginTop: 4,
    fontSize: 12,
    color: theme.colors.textSecondary
  }
});
