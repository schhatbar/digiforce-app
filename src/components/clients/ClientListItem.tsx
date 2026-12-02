import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppCard } from "@components/ui/AppCard";
import { ClientStatusBadge } from "@components/clients/ClientStatusBadge";
import type { Client } from "@api/clientsApi";
import { theme } from "@theme/theme";

function initials(name?: string | null): string {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  if (parts[0]) return parts[0].slice(0, 2).toUpperCase();
  return "?";
}

function MetaRow({
  icon,
  label
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
}) {
  return (
    <View style={styles.metaRow}>
      <Ionicons name={icon} size={14} color={theme.colors.textSecondary} />
      <Text style={styles.metaText} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

type Props = {
  client: Client;
  onPress: () => void;
};

export function ClientListItem({ client, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${client.companyName}, ${client.status || "client"}`}
    >
      <AppCard style={styles.card}>
        <View style={styles.accent} />
        <View style={styles.topRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials(client.companyName)}</Text>
          </View>
          <View style={styles.titleCol}>
            <Text style={styles.company} numberOfLines={2}>
              {client.companyName}
            </Text>
            {client.code ? (
              <Text style={styles.code} numberOfLines={1}>
                {client.code}
              </Text>
            ) : null}
          </View>
          <ClientStatusBadge status={client.status} />
        </View>

        <View style={styles.metaBlock}>
          {client.contactPerson ? (
            <MetaRow icon="person-outline" label={client.contactPerson} />
          ) : null}
          {client.phone ? <MetaRow icon="call-outline" label={client.phone} /> : null}
          {client.email ? <MetaRow icon="mail-outline" label={client.email} /> : null}
          {client.categoryName ? (
            <MetaRow icon="pricetag-outline" label={client.categoryName} />
          ) : null}
          {client.serviceType ? (
            <MetaRow icon="briefcase-outline" label={client.serviceType} />
          ) : null}
        </View>

        <View style={styles.footer}>
          <Text style={styles.openHint}>Open client</Text>
          <Ionicons name="chevron-forward" size={16} color={theme.colors.primary} />
        </View>
      </AppCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.92
  },
  card: {
    marginBottom: theme.spacing(2),
    overflow: "hidden",
    paddingTop: theme.spacing(3)
  },
  accent: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: theme.colors.primary
  },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.spacing(2)
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.primaryLight,
    borderWidth: 1,
    borderColor: `${theme.colors.primary}33`
  },
  avatarText: {
    fontSize: 14,
    fontWeight: "800",
    color: theme.colors.primaryDark
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
    gap: 2
  },
  company: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text
  },
  code: {
    fontSize: 11,
    fontWeight: "600",
    color: theme.colors.textSecondary,
    letterSpacing: 0.3
  },
  metaBlock: {
    marginTop: theme.spacing(2),
    gap: 6
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  metaText: {
    flex: 1,
    fontSize: 13,
    color: theme.colors.textSecondary
  },
  footer: {
    marginTop: theme.spacing(2),
    paddingTop: theme.spacing(2),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  openHint: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.primary
  }
});
