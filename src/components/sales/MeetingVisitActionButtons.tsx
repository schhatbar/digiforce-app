import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ManualCompleteMeetingSheet } from "@components/sales/ManualCompleteMeetingSheet";
import { useMeetingVisitActions } from "@hooks/useMeetingVisitActions";
import { isManualCompleteAllowed, requiresOnSiteGps } from "@utils/salesMeetingVisit";
import { theme } from "@theme/theme";
import type { SalesFollowUp, VisitStatus } from "@types/domain";

type Props = {
  visitStatus?: string | null;
  canAct?: boolean;
  manualEndAllowed?: boolean;
  onStartMeeting?: () => void;
  onCompleteMeeting?: () => void;
  onEndMeetingManual?: () => void;
  startingMeeting?: boolean;
  completingMeeting?: boolean;
  endingMeetingManual?: boolean;
};

/**
 * Start / Complete GPS actions for an in-person meeting (shared by follow-up rows and overdue lead cards).
 */
export function MeetingVisitActionButtons({
  visitStatus,
  canAct = false,
  manualEndAllowed = false,
  onStartMeeting,
  onCompleteMeeting,
  onEndMeetingManual,
  startingMeeting = false,
  completingMeeting = false,
  endingMeetingManual = false
}: Props) {
  if (!canAct) return null;
  const busy = startingMeeting || completingMeeting || endingMeetingManual;
  const status = (visitStatus || "not_started") as VisitStatus | "not_started";

  return (
    <>
      {status === "not_started" && onStartMeeting ? (
        <Pressable
          onPress={onStartMeeting}
          disabled={busy}
          style={({ pressed }) => [
            styles.markDoneBtn,
            pressed && styles.markDoneBtnPressed,
            busy && styles.markDoneBtnDisabled
          ]}
          accessibilityRole="button"
          accessibilityLabel="Start meeting"
        >
          {startingMeeting ? (
            <ActivityIndicator size="small" color={theme.colors.primaryDark} />
          ) : (
            <Ionicons name="navigate" size={18} color={theme.colors.primaryDark} />
          )}
          <Text style={styles.markDoneText}>{startingMeeting ? "Starting..." : "Start meeting"}</Text>
        </Pressable>
      ) : null}
      {status === "in_meeting" && onCompleteMeeting ? (
        <Pressable
          onPress={onCompleteMeeting}
          disabled={busy}
          style={({ pressed }) => [
            styles.markDoneBtn,
            pressed && styles.markDoneBtnPressed,
            busy && styles.markDoneBtnDisabled
          ]}
          accessibilityRole="button"
          accessibilityLabel="Complete meeting with client selfie"
        >
          {completingMeeting ? (
            <ActivityIndicator size="small" color={theme.colors.primaryDark} />
          ) : (
            <Ionicons name="camera" size={18} color={theme.colors.primaryDark} />
          )}
          <Text style={styles.markDoneText}>
            {completingMeeting ? "Completing..." : "Complete meeting"}
          </Text>
        </Pressable>
      ) : null}
      {status === "in_meeting" && manualEndAllowed && onEndMeetingManual ? (
        <Pressable
          onPress={onEndMeetingManual}
          disabled={busy}
          style={({ pressed }) => [
            styles.markDoneBtn,
            pressed && styles.markDoneBtnPressed,
            busy && styles.markDoneBtnDisabled
          ]}
          accessibilityRole="button"
          accessibilityLabel="End meeting with a typed location"
        >
          {endingMeetingManual ? (
            <ActivityIndicator size="small" color={theme.colors.primaryDark} />
          ) : (
            <Ionicons name="create-outline" size={18} color={theme.colors.primaryDark} />
          )}
          <Text style={styles.markDoneText}>
            {endingMeetingManual ? "Ending..." : "End meeting"}
          </Text>
        </Pressable>
      ) : null}
    </>
  );
}

type OverdueProps = {
  followUp: SalesFollowUp;
  onChanged?: () => void;
  onCompleted?: (followUp: SalesFollowUp) => void;
};

/** GPS Start / Complete on an overdue booked meeting (lead Overdue tab). */
export function OverdueMeetingVisitActions({ followUp, onChanged, onCompleted }: OverdueProps) {
  const {
    startMeeting,
    completeMeeting,
    requestManualEnd,
    submitManualEnd,
    cancelManualEnd,
    manualTarget,
    startingId,
    completingId,
    endingManuallyId
  } = useMeetingVisitActions(onChanged, onCompleted);
  if (!requiresOnSiteGps(followUp) || followUp.completedAt) return null;
  const visitStatus = followUp.visitStatus || "not_started";
  const manualEndAllowed = isManualCompleteAllowed(followUp);

  return (
    <>
      <MeetingVisitActionButtons
        visitStatus={visitStatus}
        canAct
        manualEndAllowed={manualEndAllowed}
        onStartMeeting={() => void startMeeting(followUp)}
        onCompleteMeeting={() => void completeMeeting(followUp)}
        onEndMeetingManual={() => requestManualEnd(followUp)}
        startingMeeting={startingId === followUp.id}
        completingMeeting={completingId === followUp.id}
        endingMeetingManual={endingManuallyId === followUp.id}
      />
      <ManualCompleteMeetingSheet
        visible={manualTarget?.id === followUp.id}
        followUp={manualTarget}
        submitting={endingManuallyId === followUp.id}
        onClose={cancelManualEnd}
        onSubmit={submitManualEnd}
      />
    </>
  );
}

const styles = StyleSheet.create({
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
