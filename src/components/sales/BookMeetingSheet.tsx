import React, { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { AppButton } from "@components/ui/AppButton";
import { AppDatePicker } from "@components/ui/AppDatePicker";
import { AppTextInput } from "@components/ui/AppTextInput";
import { BottomSheetModal } from "@components/ui/BottomSheetModal";
import { FormSelectField } from "@components/ui/FormSelectField";
import { MEETING_PURPOSES, normalizeMeetingPurpose } from "@constants/salesMeetingPurpose";
import { createFollowUp } from "@api/salesApi";
import { getApiErrorMessage } from "@api/client";
import {
  BOOKED_MEETING_NOTES_MIN_LENGTH,
  getFollowUpNotesError,
  getFutureDateTimeError
} from "@utils/leadActivityValidation";
import {
  openBookedMeetingConflictMessage
} from "@utils/salesMeetingBooking";
import { useAppToast } from "@hooks/useAppToast";
import { theme } from "@theme/theme";
import type { SalesFollowUp } from "@types/domain";

type Props = {
  visible: boolean;
  onClose: () => void;
  clientId?: string;
  leadId?: string;
  companyLabel?: string;
  /** Open Book a meeting row for this client/lead, if any. */
  openBooking?: SalesFollowUp | null;
  onBooked?: () => void;
};

function defaultMeetingWhen(): Date {
  const d = new Date();
  d.setMinutes(d.getMinutes() + 30);
  return d;
}

/**
 * DigiForce Book a meeting — parity with web BookClientMeetingModal
 * (purpose + description + future when, bookedMeeting: true).
 */
export function BookMeetingSheet({
  visible,
  onClose,
  clientId,
  leadId,
  companyLabel,
  openBooking = null,
  onBooked
}: Props) {
  const toast = useAppToast();
  const party: "client" | "lead" = leadId ? "lead" : "client";
  const [dueAt, setDueAt] = useState<Date>(() => defaultMeetingWhen());
  const [purpose, setPurpose] = useState("");
  const [notes, setNotes] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    due?: string;
    purpose?: string;
    notes?: string;
  }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const existingConflict = useMemo(
    () => openBookedMeetingConflictMessage(openBooking, party),
    [openBooking, party]
  );
  const bannerMessage = submitError || existingConflict;
  const bannerTitle = useMemo(() => {
    if (!bannerMessage) return "";
    if (/already in progress/i.test(bannerMessage) || /Complete this in-person meeting/i.test(bannerMessage)) {
      return "Complete the existing meeting";
    }
    if (/already has an open booked meeting/i.test(bannerMessage)) return "A meeting is already booked";
    return "Cannot book this meeting yet";
  }, [bannerMessage]);

  useEffect(() => {
    if (!visible) return;
    setDueAt(defaultMeetingWhen());
    setPurpose("");
    setNotes("");
    setFieldErrors({});
    setSubmitError(null);
  }, [visible, existingConflict]);

  const handleSubmit = async () => {
    const next: typeof fieldErrors = {};
    const dueErr = getFutureDateTimeError(dueAt, {
      required: true,
      label: "Meeting date and time"
    });
    if (dueErr) next.due = dueErr;
    if (!purpose) next.purpose = "Purpose of meeting is required.";
    const notesErr = getFollowUpNotesError(notes, {
      required: true,
      minLength: BOOKED_MEETING_NOTES_MIN_LENGTH,
      label: "Description"
    });
    if (notesErr) next.notes = notesErr;
    setFieldErrors(next);
    const first = Object.values(next)[0];
    if (first) {
      if (!existingConflict) setSubmitError(first);
      return;
    }
    if (!clientId && !leadId) {
      setSubmitError("Client or lead is required.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await createFollowUp({
        ...(leadId ? { leadId } : { clientId }),
        type: "meeting",
        dueAt: dueAt.toISOString(),
        notes: notes.trim(),
        meetingPurpose: normalizeMeetingPurpose(purpose) || purpose,
        bookedMeeting: true
      });
      onBooked?.();
      onClose();
      toast.success("Meeting booked. Use Start meeting when you arrive.");
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, "Could not book meeting."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomSheetModal
      visible={visible}
      onClose={onClose}
      title="Book a meeting"
      scrollable
      maxHeight="85%"
      footer={
        <AppButton
          label={submitting ? "Booking…" : "Book meeting"}
          onPress={() => void handleSubmit()}
          loading={submitting}
          disabled={submitting}
        />
      }
    >
      {companyLabel ? (
        <View style={styles.lockBanner}>
          <Text style={styles.lockText}>{companyLabel}</Text>
        </View>
      ) : null}

      {bannerMessage ? (
        <View
          style={styles.conflictBanner}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <Text style={styles.conflictTitle}>{bannerTitle}</Text>
          <Text style={styles.conflictBody}>{bannerMessage}</Text>
        </View>
      ) : null}

      <AppDatePicker
        label="When *"
        value={dueAt}
        onChange={date => {
          if (date) setDueAt(date);
          setFieldErrors(prev => ({ ...prev, due: undefined }));
        }}
        mode="datetime"
        minimumDate={new Date()}
        error={fieldErrors.due}
      />

      <FormSelectField
        label="Purpose of meeting"
        required
        options={MEETING_PURPOSES.map(p => ({ value: p.value, label: p.label }))}
        value={purpose}
        error={fieldErrors.purpose}
        onChange={nextPurpose => {
          setPurpose(nextPurpose);
          setFieldErrors(prev => ({ ...prev, purpose: undefined }));
        }}
      />

      <AppTextInput
        label="Description *"
        value={notes}
        onChangeText={text => {
          setNotes(text);
          setFieldErrors(prev => ({ ...prev, notes: undefined }));
        }}
        multiline
        placeholder="What is this meeting about…"
        error={fieldErrors.notes}
      />
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  lockBanner: {
    marginBottom: theme.spacing(2),
    padding: theme.spacing(2),
    borderRadius: 10,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  lockText: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.text
  },
  conflictBanner: {
    marginBottom: theme.spacing(3),
    padding: theme.spacing(3),
    borderRadius: 10,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA"
  },
  conflictTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#991B1B",
    marginBottom: 4
  },
  conflictBody: {
    fontSize: 13,
    lineHeight: 18,
    color: "#B91C1C"
  }
});
