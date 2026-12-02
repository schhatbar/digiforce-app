import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { FollowUpListItem } from "@components/sales/FollowUpListItem";
import { ManualCompleteMeetingSheet } from "@components/sales/ManualCompleteMeetingSheet";
import { useMeetingVisitActions } from "@hooks/useMeetingVisitActions";
import { requiresOnSiteGps } from "@utils/salesMeetingVisit";
import { theme } from "@theme/theme";
import type { SalesFollowUp } from "@types/domain";

type Props = {
  followUps: SalesFollowUp[];
  canStartComplete?: boolean;
  onChanged?: () => void;
  /** Fired after GPS Complete so the screen can open the Meeting update form. */
  onCompleted?: (followUp: SalesFollowUp) => void;
  onOpenVisit?: (followUpId: string) => void;
};

/**
 * Pending in-person Meeting rows with Start / Complete meeting (GPS).
 * Shared by lead Follow-ups and client Meetings so both surfaces match.
 */
export function PendingOnSiteMeetingsList({
  followUps,
  canStartComplete = false,
  onChanged,
  onCompleted,
  onOpenVisit
}: Props) {
  const pendingGps = followUps.filter(fu => requiresOnSiteGps(fu) && !fu.completedAt);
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

  if (!pendingGps.length) return null;

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>In-person GPS</Text>
      <Text style={styles.hint}>
        At the client premises tap Start meeting, then Complete meeting within 200m of that start pin.
        Selfie with the client is optional. After Complete you must log a Meeting update.
      </Text>
      {pendingGps.map(fu => (
        <FollowUpListItem
          key={fu.id}
          followUp={fu}
          canComplete={canStartComplete}
          onStartMeeting={() => void startMeeting(fu)}
          onCompleteMeeting={() => void completeMeeting(fu)}
          onEndMeetingManual={() => requestManualEnd(fu)}
          onOpenMap={onOpenVisit ? () => onOpenVisit(fu.id) : undefined}
          startingMeeting={startingId === fu.id}
          completingMeeting={completingId === fu.id}
          endingMeetingManual={endingManuallyId === fu.id}
        />
      ))}
      <ManualCompleteMeetingSheet
        visible={Boolean(manualTarget)}
        followUp={manualTarget}
        submitting={Boolean(manualTarget && endingManuallyId === manualTarget.id)}
        onClose={cancelManualEnd}
        onSubmit={submitManualEnd}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: theme.spacing(3)
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: 4
  },
  hint: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(2),
    lineHeight: 18
  }
});
