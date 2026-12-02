import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppCard } from "@components/ui/AppCard";
import { SalesVisitStatusChip } from "@components/sales/SalesVisitStatusChip";
import { formatLeadDateTime } from "@config/salesSpanco";
import { useAppTheme } from "@hooks/useAppTheme";
import type { SalesVisit } from "@types/domain";

function accentForStatus(status?: string | null): string {
  if (status === "in_meeting") return "#2563EB";
  if (status === "completed_on_site") return "#16A34A";
  return "#D97706";
}

function MetaRow({
  icon,
  label
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
}) {
  const { theme } = useAppTheme();
  return (
    <View style={styles.metaRow}>
      <Ionicons name={icon} size={14} color={theme.colors.textSecondary} />
      <Text style={[styles.metaText, { color: theme.colors.textSecondary }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

type Props = {
  visit: SalesVisit;
  onPress: () => void;
};

export function SalesVisitListItem({ visit, onPress }: Props) {
  const { theme } = useAppTheme();
  const photoCount = visit.attachments?.length ?? 0;
  const duration =
    visit.durationMinutes != null
      ? `${visit.durationMinutes} min`
      : visit.visitStatus === "in_meeting"
        ? "In progress"
        : null;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${visit.partyName || "Meeting"}, ${visit.visitStatusLabel || "visit"}`}
    >
      <AppCard style={styles.card}>
        <View style={[styles.accent, { backgroundColor: accentForStatus(visit.visitStatus) }]} />
        <View style={styles.topRow}>
          <View
            style={[
              styles.avatar,
              {
                backgroundColor: theme.colors.primaryLight,
                borderColor: `${theme.colors.primary}33`
              }
            ]}
          >
            <Ionicons name="navigate-outline" size={20} color={theme.colors.primaryDark} />
          </View>
          <View style={styles.titleCol}>
            <Text style={[styles.company, { color: theme.colors.text }]} numberOfLines={2}>
              {visit.partyName || "Meeting"}
            </Text>
            {visit.client?.companyName && visit.client.companyName !== visit.partyName ? (
              <Text style={[styles.sub, { color: theme.colors.textSecondary }]} numberOfLines={1}>
                {visit.client.companyName}
              </Text>
            ) : null}
          </View>
          <SalesVisitStatusChip status={visit.visitStatus} />
        </View>

        <View style={styles.metaBlock}>
          {visit.assignedTo?.name ? (
            <MetaRow icon="person-outline" label={visit.assignedTo.name} />
          ) : null}
          {visit.meetingStartedAt ? (
            <MetaRow icon="time-outline" label={formatLeadDateTime(visit.meetingStartedAt)} />
          ) : null}
          {duration ? <MetaRow icon="hourglass-outline" label={duration} /> : null}
          {visit.startAddress ? (
            <MetaRow icon="location-outline" label={visit.startAddress} />
          ) : null}
          {photoCount > 0 ? (
            <MetaRow
              icon="camera-outline"
              label={`${photoCount} photo${photoCount === 1 ? "" : "s"}`}
            />
          ) : null}
        </View>

        <View style={[styles.footer, { borderTopColor: theme.colors.border }]}>
          <Text style={[styles.openHint, { color: theme.colors.primary }]}>Open map</Text>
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
    marginBottom: 12,
    overflow: "hidden",
    paddingTop: 12
  },
  accent: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3
  },
  topRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
    gap: 2
  },
  company: {
    fontSize: 16,
    fontWeight: "700"
  },
  sub: {
    fontSize: 12,
    fontWeight: "600"
  },
  metaBlock: {
    marginTop: 10,
    gap: 6
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  metaText: {
    flex: 1,
    fontSize: 13
  },
  footer: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  openHint: {
    fontSize: 12,
    fontWeight: "700"
  }
});
