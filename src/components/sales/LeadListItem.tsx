import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppCard } from "@components/ui/AppCard";
import { StageBadge } from "@components/sales/StageBadge";
import { LeadTypeBadge } from "@components/sales/LeadTypeBadge";
import { OverdueMeetingVisitActions } from "@components/sales/MeetingVisitActionButtons";
import { formatMeetingMode } from "@config/salesLeadMeetingModes";
import { formatLeadDateTime } from "@config/salesSpanco";
import { formatAssigneesDisplay } from "@utils/mapSales";
import {
  getFollowUpDisplayState,
  type FollowUpChipLabel,
  type LeadListTab,
  type LeadScheduleBucket
} from "@utils/leadScheduleBucket";
import { requiresOnSiteGps } from "@utils/salesMeetingVisit";
import { getLeadCity } from "@utils/leadCityFilter";
import { getStageColor } from "@theme/stageColors";
import { theme } from "@theme/theme";
import type { SalesLead } from "@types/domain";

interface LeadListItemProps {
  lead: SalesLead;
  onPress: () => void;
  /** Which list tab rendered this row — affects unset follow-up emphasis. */
  listTab?: LeadListTab;
  /** Resolved follow-up date (lead field or open follow-up due). */
  scheduleFollowUpAt?: string | null;
  /** Tap city row to filter the list by that city. */
  onCityPress?: (city: string) => void;
  /** Start / Complete GPS on overdue booked meetings (sales.followUps.manage). */
  canStartOverdueMeeting?: boolean;
  onOverdueMeetingChanged?: () => void;
  onOverdueMeetingCompleted?: () => void;
}

function truncate(text: string | null | undefined, max = 72): string | null {
  const value = text?.trim();
  if (!value) return null;
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1)}…`;
}

function MetaChip({
  icon,
  label
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
}) {
  return (
    <View style={styles.metaChip}>
      <Ionicons name={icon} size={12} color={theme.colors.textSecondary} />
      <Text style={styles.metaChipText} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

function DetailRow({
  icon,
  label,
  value,
  valueColor
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <View style={styles.detailRow}>
      <Ionicons name={icon} size={14} color={theme.colors.textSecondary} />
      <Text style={styles.detailLabel}>{label}</Text>
      <Text
        style={[styles.detailValue, valueColor ? { color: valueColor } : null]}
        numberOfLines={2}
      >
        {value}
      </Text>
    </View>
  );
}

function getFollowUpIconBg(bucket: LeadScheduleBucket | "unset", isOverdue: boolean): string {
  if (isOverdue) return theme.colors.errorSurface;
  switch (bucket) {
    case "today":
    case "unset":
      return "#FEF3C7";
    case "future":
      return theme.colors.primaryLight;
    default:
      return theme.colors.background;
  }
}

const CHIP_STYLES: Record<
  FollowUpChipLabel,
  { bg: string; text: string }
> = {
  Overdue: { bg: theme.colors.errorSurface, text: theme.colors.error },
  Today: { bg: "#FEF3C7", text: theme.colors.warning },
  Upcoming: { bg: theme.colors.primaryLight, text: theme.colors.success },
  Unset: { bg: "#FEF3C7", text: theme.colors.warning }
};

function ScheduleChip({ label }: { label: FollowUpChipLabel }) {
  const chip = CHIP_STYLES[label];
  return (
    <View style={[styles.chip, { backgroundColor: chip.bg }]}>
      <Text style={[styles.chipText, { color: chip.text }]}>{label}</Text>
    </View>
  );
}

export const LeadListItem: React.FC<LeadListItemProps> = ({
  lead,
  onPress,
  listTab,
  scheduleFollowUpAt,
  onCityPress,
  canStartOverdueMeeting = false,
  onOverdueMeetingChanged,
  onOverdueMeetingCompleted
}) => {
  const isMeeting = lead.leadType === "meeting";
  const executive = formatAssigneesDisplay(lead);
  const stageColors = getStageColor(lead.stage);
  const followUpAt =
    scheduleFollowUpAt ?? lead.bookedMeetingOverdueAt ?? lead.followUpAt ?? null;
  const followUpState = useMemo(
    () => getFollowUpDisplayState(followUpAt, lead.stage),
    [followUpAt, lead.stage]
  );

  const cardTint = useMemo(() => {
    if (followUpState.isOverdue) return theme.colors.errorSurface;
    if (followUpState.bucket === "today") return "#FFFBEB";
    if (followUpState.bucket === "unset" && listTab === "leads") return "#FFFBEB";
    return theme.colors.surface;
  }, [followUpState.isOverdue, followUpState.bucket, listTab]);

  const activityDateLabel = isMeeting
    ? lead.meetingAt
      ? formatLeadDateTime(lead.meetingAt)
      : null
    : lead.firstCallAt
      ? formatLeadDateTime(lead.firstCallAt)
      : null;

  const activityDateTitle = isMeeting ? "Meeting" : "Call";

  const cityLine = useMemo(() => {
    const city = getLeadCity(lead);
    if (!city) return null;
    if (!isMeeting) return city;
    const mode = formatMeetingMode(lead.meetingMode);
    if (mode !== "—") return `${city} · ${mode}`;
    return city;
  }, [isMeeting, lead]);

  const pitchPreview = truncate(lead.productPitch);
  const feedbackPreview = truncate(lead.callingFeedback);
  const summaryPreview = truncate(lead.briefSummary);

  const hasDetails =
    activityDateLabel != null ||
    cityLine != null ||
    (isMeeting && summaryPreview != null) ||
    (!isMeeting && feedbackPreview != null) ||
    pitchPreview != null;

  const showUnsetChip =
    followUpState.bucket === "unset" && listTab === "leads" && followUpState.chipLabel === "Unset";

  const overdueMeeting = lead.overdueBookedMeeting;
  const showOverdueGps =
    followUpState.isOverdue &&
    canStartOverdueMeeting &&
    overdueMeeting != null &&
    requiresOnSiteGps(overdueMeeting) &&
    !overdueMeeting.completedAt;

  return (
    <AppCard
      style={[
        styles.card,
        {
          borderLeftColor: followUpState.isOverdue ? theme.colors.error : stageColors.accent,
          backgroundColor: cardTint
        },
        followUpState.isOverdue && styles.cardOverdue
      ]}
    >
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={lead.companyName}
      >
        {followUpState.isOverdue ? (
          <View style={styles.overdueBanner}>
            <View style={styles.overdueBannerIcon}>
              <Ionicons name="alert-circle" size={18} color={theme.colors.error} />
            </View>
            <View style={styles.overdueBannerText}>
              <Text style={styles.overdueBannerTitle}>Booked meeting overdue</Text>
              <Text style={styles.overdueBannerSub}>
                {showOverdueGps
                  ? "Start meeting at the premises, then complete. Or tap the card to open the lead."
                  : `Tap to open ${lead.companyName} and log an update`}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.colors.error} />
          </View>
        ) : null}

        <View style={styles.header}>
          <View style={styles.titleCol}>
            <Text style={styles.company} numberOfLines={2}>
              {lead.companyName}
            </Text>
            <View style={styles.contactRow}>
              <Ionicons name="person-outline" size={14} color={theme.colors.textSecondary} />
              <Text style={styles.contact} numberOfLines={1}>
                {lead.contactName || "No contact"}
              </Text>
            </View>
            {lead.phone ? (
              <View style={styles.contactRow}>
                <Ionicons name="call-outline" size={14} color={theme.colors.textSecondary} />
                <Text style={styles.contactSecondary} numberOfLines={1}>
                  {lead.phone}
                </Text>
              </View>
            ) : null}
            {lead.email ? (
              <View style={styles.contactRow}>
                <Ionicons name="mail-outline" size={14} color={theme.colors.textSecondary} />
                <Text style={styles.contactSecondary} numberOfLines={1}>
                  {lead.email}
                </Text>
              </View>
            ) : null}
          </View>
          <StageBadge stage={lead.stage} compact />
        </View>

        <View style={styles.metaRow}>
          <MetaChip icon="briefcase-outline" label={executive} />
          <LeadTypeBadge type={lead.leadType} compact />
        </View>

        {hasDetails ? (
          <View style={styles.detailsBox}>
            {activityDateLabel ? (
              <DetailRow
                icon="time-outline"
                label={activityDateTitle}
                value={activityDateLabel}
              />
            ) : null}

            {cityLine ? (
              <Pressable
                onPress={
                  onCityPress
                    ? () => {
                        const city = getLeadCity(lead);
                        if (city) onCityPress(city);
                      }
                    : undefined
                }
                disabled={!onCityPress}
                style={({ pressed }) => [onCityPress && pressed && styles.cityPressed]}
              >
                <DetailRow icon="location-outline" label="City" value={cityLine} />
              </Pressable>
            ) : null}

            {isMeeting && summaryPreview ? (
              <DetailRow icon="document-text-outline" label="Summary" value={summaryPreview} />
            ) : null}

            {!isMeeting && feedbackPreview ? (
              <DetailRow icon="chatbubble-outline" label="Feedback" value={feedbackPreview} />
            ) : null}

            {pitchPreview ? (
              <DetailRow icon="megaphone-outline" label="Pitched" value={pitchPreview} />
            ) : null}
          </View>
        ) : null}

        <View style={styles.followUpRow}>
          <View
            style={[
              styles.followUpIconWrap,
              {
                backgroundColor: getFollowUpIconBg(
                  followUpState.bucket,
                  followUpState.isOverdue
                )
              }
            ]}
          >
            <Ionicons name="calendar-outline" size={14} color={followUpState.text} />
          </View>
          <Text style={[styles.followUpLabel, { color: followUpState.text }]}>
            {followUpState.label}
          </Text>
          {followUpState.chipLabel ? (
            <ScheduleChip label={followUpState.chipLabel} />
          ) : showUnsetChip ? (
            <ScheduleChip label="Unset" />
          ) : null}
        </View>

        {lead.linkedClient ? (
          <View style={styles.linkedRow}>
            <Ionicons name="business-outline" size={14} color={theme.colors.primary} />
            <Text style={styles.linked} numberOfLines={1}>
              Ledger · {lead.linkedClient.companyName}
            </Text>
          </View>
        ) : null}
      </Pressable>
      {showOverdueGps && overdueMeeting ? (
        <OverdueMeetingVisitActions
          followUp={overdueMeeting}
          onChanged={onOverdueMeetingChanged}
          onCompleted={() => onOverdueMeetingCompleted?.()}
        />
      ) : null}
    </AppCard>
  );
};

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.92
  },
  cityPressed: {
    opacity: 0.85
  },
  card: {
    borderLeftWidth: 4
  },
  cardOverdue: {
    borderWidth: 1,
    borderColor: "#FECACA"
  },
  overdueBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2),
    padding: theme.spacing(2),
    borderRadius: 10,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA"
  },
  overdueBannerIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FEE2E2"
  },
  overdueBannerText: {
    flex: 1,
    minWidth: 0
  },
  overdueBannerTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: theme.colors.error
  },
  overdueBannerSub: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 16,
    color: "#B91C1C"
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2)
  },
  titleCol: {
    flex: 1,
    gap: theme.spacing(1)
  },
  company: {
    fontSize: 17,
    fontWeight: "700",
    color: theme.colors.text,
    lineHeight: 22
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(1.5)
  },
  contact: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.text
  },
  contactSecondary: {
    flex: 1,
    fontSize: 13,
    color: theme.colors.textSecondary
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: theme.spacing(1.5),
    marginBottom: theme.spacing(2)
  },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(1),
    maxWidth: "72%",
    backgroundColor: theme.colors.background,
    borderRadius: 999,
    paddingHorizontal: theme.spacing(2),
    paddingVertical: theme.spacing(1),
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  metaChipText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary
  },
  detailsBox: {
    backgroundColor: theme.colors.background,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing(2),
    marginBottom: theme.spacing(2),
    gap: theme.spacing(1.5)
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.spacing(1.5)
  },
  detailLabel: {
    width: 58,
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary,
    paddingTop: 1
  },
  detailValue: {
    flex: 1,
    fontSize: 13,
    color: theme.colors.text,
    lineHeight: 18
  },
  followUpRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(1.5),
    paddingTop: theme.spacing(2),
    borderTopWidth: 1,
    borderTopColor: theme.colors.border
  },
  followUpIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center"
  },
  followUpLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700"
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  chipText: {
    fontSize: 10,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.3
  },
  linkedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(1.5),
    marginTop: theme.spacing(2)
  },
  linked: {
    flex: 1,
    fontSize: 13,
    color: theme.colors.primary,
    fontWeight: "600"
  }
});
