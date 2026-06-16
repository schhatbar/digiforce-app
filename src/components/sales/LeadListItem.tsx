import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppCard } from "@components/ui/AppCard";
import { StageBadge } from "@components/sales/StageBadge";
import { LeadTypeBadge } from "@components/sales/LeadTypeBadge";
import { formatExecutiveDisplay } from "@utils/mapSales";
import { getStageColor } from "@theme/stageColors";
import { theme } from "@theme/theme";
import type { SalesLead } from "@types/domain";

interface LeadListItemProps {
  lead: SalesLead;
  onPress: () => void;
}

export const LeadListItem: React.FC<LeadListItemProps> = ({ lead, onPress }) => {
  const owner = lead.owner?.name ?? lead.owner?.email ?? "—";
  const executive = formatExecutiveDisplay(lead);
  const accent = getStageColor(lead.stage).accent;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      <AppCard style={[styles.card, { borderLeftColor: accent }]}>
        <View style={styles.header}>
          <View style={styles.titleCol}>
            <View style={styles.badgeRow}>
              <LeadTypeBadge type={lead.leadType} compact />
            </View>
            <Text style={styles.company} numberOfLines={1}>
              {lead.companyName}
            </Text>
            <Text style={styles.contact} numberOfLines={1}>
              {lead.contactName || "—"}
              {lead.phone ? ` · ${lead.phone}` : ""}
            </Text>
          </View>
          <StageBadge stage={lead.stage} compact />
        </View>

        {lead.followUpAt ? (
          <View style={styles.row}>
            <Ionicons name="calendar-outline" size={14} color={theme.colors.warning} />
            <Text style={styles.followUp}>
              Follow-up {new Date(lead.followUpAt).toLocaleDateString()}
            </Text>
          </View>
        ) : null}

        {lead.linkedClient ? (
          <View style={styles.row}>
            <Ionicons name="business-outline" size={14} color={theme.colors.primary} />
            <Text style={styles.linked}>{lead.linkedClient.companyName}</Text>
          </View>
        ) : null}

        <Text style={styles.meta}>
          {owner} · {executive}
        </Text>
      </AppCard>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.92
  },
  card: {
    borderLeftWidth: 4
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2)
  },
  titleCol: {
    flex: 1
  },
  badgeRow: {
    flexDirection: "row",
    marginBottom: theme.spacing(1)
  },
  company: {
    fontSize: 17,
    fontWeight: "700",
    color: theme.colors.text
  },
  contact: {
    marginTop: 4,
    fontSize: 14,
    color: theme.colors.textSecondary
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(1),
    marginBottom: theme.spacing(1)
  },
  followUp: {
    fontSize: 13,
    color: theme.colors.warning,
    fontWeight: "600"
  },
  linked: {
    fontSize: 13,
    color: theme.colors.primary,
    fontWeight: "600"
  },
  meta: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing(1)
  }
});
