import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AppCard } from "@components/ui/AppCard";
import { theme } from "@theme/theme";

interface SimpleListRowProps {
  title: string;
  subtitle?: string;
  meta?: string;
  onPress?: () => void;
}

export const SimpleListRow: React.FC<SimpleListRowProps> = ({
  title,
  subtitle,
  meta,
  onPress
}) => (
  <Pressable onPress={onPress} disabled={onPress == null}>
    <AppCard style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      {subtitle != null && subtitle !== "" ? (
        <Text style={styles.subtitle}>{subtitle}</Text>
      ) : null}
      {meta != null && meta !== "" ? <Text style={styles.meta}>{meta}</Text> : null}
    </AppCard>
  </Pressable>
);

const styles = StyleSheet.create({
  card: {
    marginBottom: theme.spacing(2)
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text
  },
  subtitle: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing(0.5)
  },
  meta: {
    fontSize: 12,
    color: theme.colors.primary,
    marginTop: theme.spacing(1),
    fontWeight: "600"
  }
});
