import React, { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AppButton } from "@components/ui/AppButton";
import {
  FollowUpForm,
  type FollowUpFormSubmit
} from "@components/sales/FollowUpForm";
import { BookMeetingSheet } from "@components/sales/BookMeetingSheet";
import { PendingOnSiteMeetingsList } from "@components/sales/PendingOnSiteMeetingsList";
import { listFollowUps } from "@api/salesApi";
import { findOpenBookedMeeting } from "@utils/salesMeetingBooking";
import { theme } from "@theme/theme";
import type { SalesFollowUp } from "@types/domain";

interface LeadFollowUpsPanelProps {
  leadId: string;
  companyName?: string;
  /** Schedule follow-up form (leads.manage or followUps.manage). */
  canManage?: boolean;
  /** Start / Complete meeting — API requires sales.followUps.manage. */
  canStartCompleteMeeting?: boolean;
  isSubmitting?: boolean;
  clearingOverdue?: boolean;
  onSubmitFollowUp: (payload: FollowUpFormSubmit) => Promise<void>;
  onOpenVisit?: (followUpId: string) => void;
  onMeetingUpdateSaved?: () => void;
}

/**
 * Lead detail Follow-ups tab — same Start/Complete meeting GPS block as client Meetings.
 */
export const LeadFollowUpsPanel: React.FC<LeadFollowUpsPanelProps> = ({
  leadId,
  companyName,
  canManage = false,
  canStartCompleteMeeting = false,
  isSubmitting = false,
  clearingOverdue = false,
  onSubmitFollowUp,
  onOpenVisit,
  onMeetingUpdateSaved
}) => {
  const queryClient = useQueryClient();
  const [bookOpen, setBookOpen] = useState(false);
  const [forceMeetingUpdate, setForceMeetingUpdate] = useState(false);
  const [forcedPurpose, setForcedPurpose] = useState("");

  const {
    data: followUps = [],
    refetch
  } = useQuery({
    queryKey: ["sales-follow-ups", leadId],
    queryFn: () => listFollowUps({ leadId }),
    enabled: Boolean(leadId)
  });

  const openBooked = useMemo(() => findOpenBookedMeeting(followUps), [followUps]);
  const bookedMeetingPurpose =
    (forceMeetingUpdate && forcedPurpose) || openBooked?.meetingPurpose || "";

  const onGpsChanged = () => {
    void refetch();
    void queryClient.invalidateQueries({ queryKey: ["lead-history", leadId] });
    void queryClient.invalidateQueries({ queryKey: ["sales-visits"] });
  };

  const handleCompleted = (fu: SalesFollowUp) => {
    setForcedPurpose(String(fu.meetingPurpose || openBooked?.meetingPurpose || ""));
    setForceMeetingUpdate(true);
  };

  const handleSubmit = async (payload: FollowUpFormSubmit) => {
    await onSubmitFollowUp(payload);
    if (forceMeetingUpdate) {
      setForceMeetingUpdate(false);
      setForcedPurpose("");
      onMeetingUpdateSaved?.();
    }
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.sectionTitle}>Follow-ups</Text>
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
          isSubmitting={isSubmitting}
          clearingOverdue={clearingOverdue}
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
          You need permission to schedule follow-ups. Pending in-person meetings still show above when
          present; Start meeting needs sales.followUps.manage. Saved entries appear on the History tab.
        </Text>
      )}

      <BookMeetingSheet
        visible={bookOpen}
        onClose={() => setBookOpen(false)}
        leadId={leadId}
        companyLabel={companyName ? `Lead: ${companyName}` : undefined}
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
