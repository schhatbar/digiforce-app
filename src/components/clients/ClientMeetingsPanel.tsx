import React, { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AppButton } from "@components/ui/AppButton";
import { FollowUpForm, type FollowUpFormSubmit } from "@components/sales/FollowUpForm";
import { BookMeetingSheet } from "@components/sales/BookMeetingSheet";
import { PendingOnSiteMeetingsList } from "@components/sales/PendingOnSiteMeetingsList";
import { listFollowUps } from "@api/salesApi";
import { FOLLOW_UP_TYPES } from "@config/salesSpanco";
import { findOpenBookedMeeting } from "@utils/salesMeetingBooking";
import { theme } from "@theme/theme";
import type { SalesFollowUp } from "@types/domain";

interface ClientMeetingsPanelProps {
  clientId: string;
  companyName?: string;
  canManage?: boolean;
  /** Start / Complete meeting — API requires sales.followUps.manage. */
  canStartCompleteMeeting?: boolean;
  isSubmitting?: boolean;
  onSubmitMeeting: (payload: FollowUpFormSubmit) => Promise<void>;
  onOpenVisit?: (followUpId: string) => void;
  /** After mandatory post-Complete meeting update is saved. */
  onMeetingUpdateSaved?: () => void;
}

/**
 * Write-only meeting form. History (Activity) holds the list and type filters.
 * Pending in-person rows stay here so GPS start/complete still has a place to tap.
 */
export const ClientMeetingsPanel: React.FC<ClientMeetingsPanelProps> = ({
  clientId,
  companyName,
  canManage = false,
  canStartCompleteMeeting = false,
  isSubmitting = false,
  onSubmitMeeting,
  onOpenVisit,
  onMeetingUpdateSaved
}) => {
  const queryClient = useQueryClient();
  const [bookOpen, setBookOpen] = useState(false);
  const [forceMeetingUpdate, setForceMeetingUpdate] = useState(false);
  const [forcedPurpose, setForcedPurpose] = useState("");

  const { data: followUps = [], refetch } = useQuery({
    queryKey: ["sales-follow-ups", "client", clientId],
    queryFn: () => listFollowUps({ clientId }),
    enabled: Boolean(clientId)
  });

  const openBooked = useMemo(() => findOpenBookedMeeting(followUps), [followUps]);
  const bookedMeetingPurpose =
    (forceMeetingUpdate && forcedPurpose) || openBooked?.meetingPurpose || "";

  const onGpsChanged = () => {
    void refetch();
    void queryClient.invalidateQueries({ queryKey: ["client-history", clientId] });
    void queryClient.invalidateQueries({ queryKey: ["sales-visits"] });
  };

  const handleCompleted = (fu: SalesFollowUp) => {
    setForcedPurpose(String(fu.meetingPurpose || openBooked?.meetingPurpose || ""));
    setForceMeetingUpdate(true);
  };

  const handleSubmit = async (payload: FollowUpFormSubmit) => {
    await onSubmitMeeting(payload);
    if (forceMeetingUpdate) {
      setForceMeetingUpdate(false);
      setForcedPurpose("");
      onMeetingUpdateSaved?.();
    }
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.sectionTitle}>Meetings</Text>
      <Text style={styles.sectionHint}>
        Book a meeting first, then Start / Complete at the premises (selfie optional). After Complete,
        log a Meeting update (Description required). Call and General can be logged anytime. Optional
        TBRO reminds ~1 hour before.
      </Text>

      {canManage ? (
        <AppButton
          label="Book a meeting"
          variant="outline"
          onPress={() => setBookOpen(true)}
          style={styles.bookBtn}
        />
      ) : null}

      <PendingOnSiteMeetingsList
        followUps={followUps}
        canStartComplete={canStartCompleteMeeting}
        onChanged={onGpsChanged}
        onCompleted={handleCompleted}
        onOpenVisit={onOpenVisit}
      />

      {canManage ? (
        <FollowUpForm
          variant="client"
          types={FOLLOW_UP_TYPES}
          isSubmitting={isSubmitting}
          hasBookedMeeting={Boolean(openBooked) || forceMeetingUpdate}
          bookedMeetingPurpose={bookedMeetingPurpose}
          bookedMeetingDueAt={
            openBooked?.completedAt || (openBooked?.outcome && openBooked.outcome !== "scheduled")
              ? ""
              : openBooked?.dueAt || ""
          }
          forceMeetingUpdate={forceMeetingUpdate}
          onSubmit={handleSubmit}
        />
      ) : (
        <Text style={styles.readonlyHint}>
          You need permission to log meetings. Pending in-person meetings still show above when present;
          Start meeting needs sales.followUps.manage. Saved entries appear on the Activity tab.
        </Text>
      )}

      <BookMeetingSheet
        visible={bookOpen}
        onClose={() => setBookOpen(false)}
        clientId={clientId}
        companyLabel={companyName ? `Client: ${companyName}` : undefined}
        onBooked={() => {
          void refetch();
          onGpsChanged();
        }}
        openBooking={openBooked}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    marginBottom: theme.spacing(2)
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: theme.colors.text,
    marginBottom: 4
  },
  sectionHint: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(2),
    lineHeight: 18
  },
  bookBtn: {
    marginBottom: theme.spacing(2)
  },
  readonlyHint: {
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(3),
    padding: theme.spacing(3),
    borderRadius: 10,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border
  }
});
