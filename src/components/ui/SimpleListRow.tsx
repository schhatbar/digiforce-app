import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AppCard } from "@components/ui/AppCard";
import { StatusChip } from "@components/ui/StatusChip";
import { displayText } from "@utils/displayValue";
import { theme } from "@theme/theme";

interface SimpleListRowProps {
  title: string;
  subtitle?: string;
  meta?: string;
  status?: unknown;
  onPress?: () => void;
}

export const SimpleListRow: React.FC<SimpleListRowProps> = ({
  title,
  subtitle,
  meta,
  status,
  onPress
}) => (
  <Pressable onPress={onPress} disabled={onPress == null}>
    <AppCard style={styles.card}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>{displayText(title)}</Text>
        {status != null ? <StatusChip status={status} /> : null}
      </View>
      {subtitle != null && subtitle !== "" ? (
        <Text style={styles.subtitle}>{displayText(subtitle)}</Text>
      ) : null}
      {meta != null && meta !== "" ? (
        <Text style={styles.meta}>{displayText(meta)}</Text>
      ) : null}
    </AppCard>
  </Pressable>
);

const styles = StyleSheet.create({
  card: {
    marginBottom: theme.spacing(2)
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing(2)
  },
  title: {
    flex: 1,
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
