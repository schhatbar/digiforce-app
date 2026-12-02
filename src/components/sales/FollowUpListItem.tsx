import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppCard } from "@components/ui/AppCard";
import { MeetingVisitActionButtons } from "@components/sales/MeetingVisitActionButtons";
import { SalesVisitStatusChip } from "@components/sales/SalesVisitStatusChip";
import { formatFollowUpType, formatLeadDateTime } from "@config/salesSpanco";
import { isManualCompleteAllowed, requiresOnSiteGps } from "@utils/salesMeetingVisit";
import { theme } from "@theme/theme";
import type { SalesFollowUp } from "@types/domain";

interface FollowUpListItemProps {
  followUp: SalesFollowUp;
  onComplete?: () => void;
  onStartMeeting?: () => void;
  onCompleteMeeting?: () => void;
  onEndMeetingManual?: () => void;
  onOpenMap?: () => void;
  canComplete?: boolean;
  completing?: boolean;
  startingMeeting?: boolean;
  completingMeeting?: boolean;
  endingMeetingManual?: boolean;
}

const TYPE_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  call: "call-outline",
  meeting: "people-outline",
  online_meeting: "videocam-outline",
  other: "ellipsis-horizontal-circle-outline",
  feedback: "chatbubble-ellipses-outline"
};

export const FollowUpListItem: React.FC<FollowUpListItemProps> = ({
  followUp,
  onComplete,
  onStartMeeting,
  onCompleteMeeting,
  onEndMeetingManual,
  onOpenMap,
  canComplete = false,
  completing = false,
  startingMeeting = false,
  completingMeeting = false,
  endingMeetingManual = false
}) => {
  const isDone = followUp.completedAt != null && followUp.completedAt !== "";
  const onSite = requiresOnSiteGps(followUp);
  const visitStatus = followUp.visitStatus || (onSite ? "not_started" : null);
  const icon = TYPE_ICONS[followUp.type] ?? TYPE_ICONS.other;

  return (
    <AppCard
      style={[
        styles.card,
        isDone ? styles.cardDone : styles.cardScheduled
      ]}
    >
      <View style={styles.row}>
        <View style={[styles.iconWrap, isDone ? styles.iconDone : styles.iconScheduled]}>
          <Ionicons
            name={icon}
            size={18}
            color={isDone ? theme.colors.success : theme.colors.primary}
          />
        </View>
        <View style={styles.content}>
          <View style={styles.titleRow}>
            <Text style={styles.type}>{formatFollowUpType(followUp.type)}</Text>
            {onSite ? (
              <SalesVisitStatusChip status={visitStatus} />
            ) : (
              <View style={[styles.statusPill, isDone ? styles.statusDone : styles.statusOpen]}>
                <Text style={[styles.statusText, isDone && styles.statusTextDone]}>
                  {isDone ? "Done" : "Open"}
                </Text>
              </View>
            )}
          </View>
          <Text style={styles.due}>
            {isDone ? "Completed" : "Due"} · {formatLeadDateTime(followUp.dueAt)}
          </Text>
          {followUp.startAddress ? (
            <Text style={styles.meta}>
              {visitStatus === "completed_on_site" ? "On site · " : "Started · "}
              {followUp.startAddress}
              {followUp.endDistanceMeters != null
                ? ` · ${Math.round(followUp.endDistanceMeters)}m from start`
                : ""}
            </Text>
          ) : null}
          {followUp.notes ? <Text style={styles.notes}>{followUp.notes}</Text> : null}
          {followUp.assignedTo?.name ? (
            <Text style={styles.meta}>Assigned: {followUp.assignedTo.name}</Text>
          ) : null}
          {onSite && visitStatus === "in_meeting" ? (
            <Text style={styles.recording}>
              {isManualCompleteAllowed(followUp)
                ? "A manager allowed End meeting from anywhere. Type the location, or Complete meeting if you are still within 200m of the start pin."
                : "Recording travel path. Complete meeting must be within 200m of the start pin. A selfie with the client is optional."}
            </Text>
          ) : null}
          <MeetingVisitActionButtons
            visitStatus={visitStatus}
            canAct={onSite && canComplete}
            manualEndAllowed={isManualCompleteAllowed(followUp)}
            onStartMeeting={onStartMeeting}
            onCompleteMeeting={onCompleteMeeting}
            onEndMeetingManual={onEndMeetingManual}
            startingMeeting={startingMeeting}
            completingMeeting={completingMeeting}
            endingMeetingManual={endingMeetingManual}
          />
          {onSite && followUp.startLatitude != null && onOpenMap ? (
            <Pressable
              onPress={onOpenMap}
              style={({ pressed }) => [styles.mapBtn, pressed && styles.markDoneBtnPressed]}
              accessibilityRole="button"
              accessibilityLabel="View meeting map"
            >
              <Ionicons name="map-outline" size={16} color={theme.colors.primaryDark} />
              <Text style={styles.mapBtnText}>View map</Text>
            </Pressable>
          ) : null}
          {!onSite && !isDone && canComplete && onComplete ? (
            <Pressable
              onPress={onComplete}
              disabled={completing}
              style={({ pressed }) => [
                styles.markDoneBtn,
                pressed && styles.markDoneBtnPressed,
                completing && styles.markDoneBtnDisabled
              ]}
              accessibilityRole="button"
              accessibilityLabel="Mark follow-up done"
            >
              {completing ? (
                <ActivityIndicator size="small" color={theme.colors.primaryDark} />
              ) : (
                <Ionicons name="checkmark-circle" size={18} color={theme.colors.primaryDark} />
              )}
              <Text style={styles.markDoneText}>{completing ? "Saving..." : "Mark done"}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </AppCard>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: theme.spacing(2)
  },
  cardScheduled: {
    backgroundColor: "#FAFFFE"
  },
  cardDone: {
    backgroundColor: "#F8FAFC",
    opacity: 0.95
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.spacing(2)
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center"
  },
  iconScheduled: {
    backgroundColor: theme.colors.primaryLight
  },
  iconDone: {
    backgroundColor: "#DCFCE7"
  },
  content: {
    flex: 1
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing(2)
  },
  type: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.text,
    flex: 1
  },
  statusPill: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  statusOpen: {
    backgroundColor: "#FEF3C7"
  },
  statusDone: {
    backgroundColor: "#DCFCE7"
  },
  statusText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#92400E",
    textTransform: "uppercase"
  },
  statusTextDone: {
    color: "#166534"
  },
  due: {
    marginTop: theme.spacing(1),
    fontSize: 13,
    color: theme.colors.textSecondary
  },
  notes: {
    marginTop: theme.spacing(1),
    fontSize: 14,
    color: theme.colors.text,
    lineHeight: 20
  },
  meta: {
    marginTop: theme.spacing(1),
    fontSize: 12,
    color: theme.colors.textSecondary
  },
  recording: {
    marginTop: theme.spacing(1),
    fontSize: 12,
    color: "#1E40AF",
    fontWeight: "600"
  },
  markDoneBtn: {
    marginTop: theme.spacing(2),
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    borderRadius: 999,
    backgroundColor: theme.colors.primaryLight,
    borderWidth: 1,
    borderColor: `${theme.colors.primary}55`
  },
  mapBtn: {
    marginTop: theme.spacing(1),
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: theme.spacing(1)
  },
  mapBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.colors.primaryDark
  },
  markDoneBtnPressed: {
    opacity: 0.85
  },
  markDoneBtnDisabled: {
    opacity: 0.6
  },
  markDoneText: {
    fontSize: 13,
    fontWeight: "800",
    color: theme.colors.primaryDark
  }
});
