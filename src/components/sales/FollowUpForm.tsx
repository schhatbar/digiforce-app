import React, { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { AppButton } from "@components/ui/AppButton";
import { AppDatePicker } from "@components/ui/AppDatePicker";
import { AppTextInput } from "@components/ui/AppTextInput";
import { AppCard } from "@components/ui/AppCard";
import { LabelValueRow } from "@components/ui/LabelValueRow";
import { FOLLOW_UP_TYPES, followUpUpdateLabel, formatFollowUpType } from "@config/salesSpanco";
import { MEETING_PURPOSES, formatMeetingPurpose, normalizeMeetingPurpose } from "@constants/salesMeetingPurpose";
import { theme } from "@theme/theme";
import type { FollowUpType } from "@types/domain";
import {
  followUpNotesMinLength,
  getFollowUpNotesError,
  getFutureDateTimeError
} from "@utils/leadActivityValidation";
import { useAppToast } from "@hooks/useAppToast";
import { bookedMeetingUpdateTooEarlyMessage } from "@utils/salesMeetingBooking";
import { CALL_RESULTS, normalizeCallResult } from "@constants/salesCallResult";

const NEEDS_BOOKING = new Set<FollowUpType>(["meeting", "online_meeting"]);

function nowDate(): Date {
  return new Date();
}

export interface FollowUpFormSubmit {
  type: FollowUpType;
  notes: string;
  tbroAt?: string | null;
  meetingPurpose?: string;
  callResult?: string;
  file?: { uri: string; name: string; type: string } | null;
}

interface FollowUpFormProps {
  onSubmit: (payload: FollowUpFormSubmit) => Promise<void>;
  isSubmitting?: boolean;
  /** When true, show that scheduling today+ clears this overdue lead even if others remain. */
  clearingOverdue?: boolean;
  types?: ReadonlyArray<{ value: FollowUpType; label: string }>;
  variant?: "lead" | "client";
  hasBookedMeeting?: boolean;
  bookedMeetingPurpose?: string;
  bookedMeetingDueAt?: string;
  /**
   * After GPS Complete: lock Type to Meeting and require Description before leaving.
   * Banner explains the mandatory meeting update.
   */
  forceMeetingUpdate?: boolean;
}

/**
 * Schedule follow-up — matches web LeadFollowUpForm:
 * Type, Purpose (Call picker / Meeting locked from booking), Description, TBRO, document, Submit.
 * Activity logs have no due date and no complete status.
 */
export const FollowUpForm: React.FC<FollowUpFormProps> = ({
  onSubmit,
  isSubmitting = false,
  clearingOverdue = false,
  types = FOLLOW_UP_TYPES,
  variant = "lead",
  hasBookedMeeting = false,
  bookedMeetingPurpose = "",
  bookedMeetingDueAt = "",
  forceMeetingUpdate = false
}) => {
  const toast = useAppToast();
  const [followUpType, setFollowUpType] = useState<FollowUpType>(
    forceMeetingUpdate ? "meeting" : "call"
  );
  const [notes, setNotes] = useState("");
  const [tbroAt, setTbroAt] = useState<Date | null>(null);
  const [meetingPurpose, setMeetingPurpose] = useState("");
  const [callResult, setCallResult] = useState("");
  const [callResultError, setCallResultError] = useState<string | null>(null);
  const [tbroError, setTbroError] = useState<string | null>(null);
  const [purposeError, setPurposeError] = useState<string | null>(null);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [successCount, setSuccessCount] = useState(0);
  const [file, setFile] = useState<{ uri: string; name: string; type: string } | null>(null);

  const notesMin = followUpNotesMinLength({ type: followUpType });
  const descriptionLabel = followUpUpdateLabel(followUpType);
  const needsBooked = NEEDS_BOOKING.has(followUpType);
  const effectiveHasBooked = hasBookedMeeting || forceMeetingUpdate;
  const blocked = needsBooked && !effectiveHasBooked;
  const tooEarlyMessage = needsBooked
    ? bookedMeetingUpdateTooEarlyMessage({
        isBookedMeeting: true,
        outcome: "scheduled",
        dueAt: bookedMeetingDueAt || null
      })
    : "";
  const purposeLockedToBooking =
    (needsBooked && Boolean(String(bookedMeetingPurpose || "").trim())) || forceMeetingUpdate;
  const showPurposePicker = followUpType === "call";
  const showPurposeReadout = purposeLockedToBooking;
  const showPurpose = showPurposePicker || showPurposeReadout;
  const purposeLabel = `Purpose of ${formatFollowUpType(followUpType)}`;
  const lockedPurposeLabel = formatMeetingPurpose(bookedMeetingPurpose);
  const noteLen = notes.trim().length;
  const liveNotesError = useMemo(
    () =>
      notesError ||
      getFollowUpNotesError(notes, {
        required: false,
        minLength: notesMin,
        label: descriptionLabel
      }),
    [notes, notesError, notesMin, descriptionLabel]
  );
  const typeOptions = types?.length ? types : FOLLOW_UP_TYPES;
  const isClient = variant === "client";

  useEffect(() => {
    if (purposeLockedToBooking) {
      setMeetingPurpose(normalizeMeetingPurpose(bookedMeetingPurpose) || "");
      setPurposeError(null);
    }
  }, [purposeLockedToBooking, bookedMeetingPurpose, followUpType]);

  useEffect(() => {
    if (!forceMeetingUpdate) return;
    setFollowUpType("meeting");
    setMeetingPurpose(normalizeMeetingPurpose(bookedMeetingPurpose) || "");
  }, [forceMeetingUpdate, bookedMeetingPurpose]);

  const resetForm = () => {
    setNotes("");
    setTbroAt(null);
    setMeetingPurpose("");
    setCallResult("");
    setFollowUpType(forceMeetingUpdate ? "meeting" : "call");
    setNotesError(null);
    setTbroError(null);
    setPurposeError(null);
    setCallResultError(null);
    setFile(null);
  };

  const handleTypeChange = (next: FollowUpType) => {
    if (forceMeetingUpdate) return;
    setFollowUpType(next);
    if (NEEDS_BOOKING.has(next)) {
      setMeetingPurpose(normalizeMeetingPurpose(bookedMeetingPurpose) || "");
      setPurposeError(null);
    } else if (next !== "call") {
      setMeetingPurpose("");
      setPurposeError(null);
      setCallResult("");
      setCallResultError(null);
    }
  };

  const handleSubmit = async () => {
    const nextErrors: { tbro?: string; purpose?: string; notes?: string; callResult?: string } = {};
    const purposeForSubmit = purposeLockedToBooking
      ? normalizeMeetingPurpose(bookedMeetingPurpose) || ""
      : followUpType === "call"
        ? normalizeMeetingPurpose(meetingPurpose) || meetingPurpose
        : "";
    if (showPurposePicker && !purposeForSubmit) {
      nextErrors.purpose = `${purposeLabel} is required.`;
    }
    const callResultForSubmit = followUpType === "call" ? normalizeCallResult(callResult) : "";
    if (followUpType === "call" && !callResultForSubmit) {
      nextErrors.callResult = "Select Talked or Not talked.";
    }
    if (needsBooked && effectiveHasBooked && !purposeForSubmit) {
      nextErrors.purpose = "Booked meeting is missing a purpose. Rebook the meeting with a purpose.";
    }
    if (tbroAt) {
      const tbroErr = getFutureDateTimeError(tbroAt, {
        required: false,
        label: "TBRO date and time"
      });
      if (tbroErr) nextErrors.tbro = tbroErr;
    }
    const notesErr = getFollowUpNotesError(notes, {
      required: true,
      minLength: notesMin,
      label: descriptionLabel
    });
    if (notesErr) nextErrors.notes = notesErr;

    setTbroError(nextErrors.tbro ?? null);
    setPurposeError(nextErrors.purpose ?? null);
    setCallResultError(nextErrors.callResult ?? null);
    setNotesError(nextErrors.notes ?? null);
    const first = nextErrors.purpose || nextErrors.callResult || nextErrors.tbro || nextErrors.notes;
    if (first) {
      toast.error(first);
      return;
    }
    if (blocked) {
      toast.error("Book a meeting first before adding Meeting or Online meeting feedback.");
      return;
    }
    if (tooEarlyMessage) {
      toast.error(tooEarlyMessage);
      return;
    }

    try {
      await onSubmit({
        type: followUpType,
        notes: notes.trim(),
        tbroAt: tbroAt ? tbroAt.toISOString() : null,
        ...(purposeForSubmit ? { meetingPurpose: purposeForSubmit } : {}),
        ...(followUpType === "call" ? { callResult: callResultForSubmit } : {}),
        file
      });
      setSuccessCount(c => c + 1);
      resetForm();
    } catch {
      /* Parent mutation surfaces errors via toast */
    }
  };

  return (
    <AppCard style={styles.card}>
      <View style={styles.titleRow}>
        <Ionicons name="calendar-outline" size={20} color={theme.colors.primary} />
        <Text style={styles.title}>{isClient ? "Log a meeting update" : "Schedule follow-up"}</Text>
      </View>
      <Text style={styles.hint}>
        {forceMeetingUpdate
          ? "Meeting completed on site. Log what happened (Description required) before you leave this screen."
          : isClient
            ? "Call and General go to Activity immediately. Meeting and Online meeting need a booked meeting first — purpose comes from that booking. Optional TBRO (future) reminds ~1 hour before."
            : clearingOverdue
              ? "This lead is overdue. Saving this update counts as today. Other overdue leads do not block this save."
              : "Call and General add to Activity immediately. There is no follow-up due date. Meeting and Online meeting need a booked meeting first — purpose comes from that booking. Optional TBRO (future) reminds ~1 hour before."}
      </Text>

      {forceMeetingUpdate ? (
        <View style={styles.forceBanner}>
          <Text style={styles.forceText}>
            Required: Meeting update after Complete. Selfie was optional; Description is mandatory.
          </Text>
        </View>
      ) : null}

      {tooEarlyMessage ? (
        <View style={styles.blockBanner}>
          <Text style={styles.blockText}>{tooEarlyMessage}</Text>
        </View>
      ) : null}

      {blocked ? (
        <View style={styles.blockBanner}>
          <Text style={styles.blockText}>
            Book a meeting first before adding Meeting or Online meeting feedback.
          </Text>
        </View>
      ) : null}

      <Text style={styles.label}>Type</Text>
      <View style={styles.typeRow}>
        {typeOptions.map(type => (
          <Pressable
            key={type.value}
            style={[styles.typeChip, followUpType === type.value && styles.typeChipActive]}
            onPress={() => handleTypeChange(type.value)}
            disabled={forceMeetingUpdate}
          >
            <Text
              style={[
                styles.typeChipText,
                followUpType === type.value && styles.typeChipTextActive
              ]}
            >
              {type.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {showPurpose ? (
        showPurposeReadout ? (
          <View style={styles.purposeBlock}>
            <LabelValueRow
              label={purposeLabel}
              value={lockedPurposeLabel}
              layout="stacked"
              isLast
            />
            <Text style={styles.fileHint}>
              Taken from the booked meeting — change it by editing or rebooking that meeting.
            </Text>
          </View>
        ) : (
          <View style={styles.purposeBlock}>
            <Text style={styles.label}>{purposeLabel} *</Text>
            <View style={styles.typeRow}>
              {MEETING_PURPOSES.map(opt => (
                <Pressable
                  key={opt.value}
                  style={[styles.typeChip, meetingPurpose === opt.value && styles.typeChipActive]}
                  onPress={() => {
                    setMeetingPurpose(opt.value);
                    if (purposeError) setPurposeError(null);
                  }}
                >
                  <Text
                    style={[
                      styles.typeChipText,
                      meetingPurpose === opt.value && styles.typeChipTextActive
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            {purposeError ? <Text style={styles.fieldError}>{purposeError}</Text> : null}
          </View>
        )
      ) : null}

      {followUpType === "call" ? (
        <View style={styles.purposeBlock}>
          <Text style={styles.label}>Call result *</Text>
          <View style={styles.typeRow}>
            {CALL_RESULTS.map(opt => (
              <Pressable
                key={opt.value}
                style={[styles.typeChip, callResult === opt.value && styles.typeChipActive]}
                onPress={() => {
                  setCallResult(opt.value);
                  if (callResultError) setCallResultError(null);
                }}
              >
                <Text
                  style={[
                    styles.typeChipText,
                    callResult === opt.value && styles.typeChipTextActive
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            ))}
          </View>
          {callResultError ? <Text style={styles.fieldError}>{callResultError}</Text> : null}
        </View>
      ) : null}

      <AppTextInput
        label={`${descriptionLabel} *${notesMin > 1 ? ` (min ${notesMin} characters)` : ""}`}
        value={notes}
        onChangeText={text => {
          setNotes(text);
          if (notesError) setNotesError(null);
        }}
        multiline
        placeholder="What happened, and what to discuss or follow up on…"
        error={
          notesError ||
          (liveNotesError && noteLen > 0 ? liveNotesError : undefined) ||
          undefined
        }
      />
      {notesMin > 1 ? (
        <Text
          style={[
            styles.charCount,
            noteLen > 0 && noteLen < notesMin ? styles.charCountWarn : null
          ]}
        >
          {noteLen}/{notesMin} characters
        </Text>
      ) : (
        <Text style={styles.charCount}>Required description (any length).</Text>
      )}

      <AppDatePicker
        label="TBRO date & time (optional)"
        value={tbroAt}
        onChange={date => {
          setTbroAt(date);
          if (tbroError) setTbroError(null);
        }}
        mode="datetime"
        minimumDate={nowDate()}
        error={tbroError ?? undefined}
      />
      {tbroAt ? (
        <Pressable onPress={() => setTbroAt(null)} style={{ marginBottom: theme.spacing(2) }}>
          <Text style={styles.fileName}>Clear TBRO date</Text>
        </Pressable>
      ) : (
        <Text style={styles.fileHint}>To be reopen — must be in the future. Reminder ~1 hour before.</Text>
      )}

      <View style={styles.fileBlock}>
        <Text style={styles.label}>Document (optional)</Text>
        <AppButton
          label={file ? "Change document" : "Attach document"}
          variant="outline"
          compact
          onPress={() => {
            void (async () => {
              try {
                const result = await DocumentPicker.getDocumentAsync({
                  type: [
                    "application/pdf",
                    "application/msword",
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                    "image/*",
                    "text/plain",
                    "text/csv",
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  ],
                  copyToCacheDirectory: true
                });
                if (result.canceled) return;
                const asset = result.assets?.[0];
                if (!asset?.uri) return;
                setFile({
                  uri: asset.uri,
                  name: asset.name || "document",
                  type: asset.mimeType || "application/octet-stream"
                });
              } catch {
                toast.error("Could not pick a document.");
              }
            })();
          }}
        />
        {file ? (
          <Pressable onPress={() => setFile(null)}>
            <Text style={styles.fileName}>
              {file.name} · tap to remove
            </Text>
          </Pressable>
        ) : (
          <Text style={styles.fileHint}>PDF, Word, Excel, or image. Max 20 MB. Shown on this activity log.</Text>
        )}
      </View>

      <AppButton
        label={isSubmitting ? "Saving…" : "Submit"}
        onPress={() => void handleSubmit()}
        loading={isSubmitting}
        disabled={blocked || Boolean(tooEarlyMessage)}
      />

      {successCount > 0 ? (
        <View style={styles.successBanner}>
          <Ionicons name="checkmark-circle" size={18} color={theme.colors.success} />
          <Text style={styles.successText}>
            {successCount} {isClient ? "meeting" : "follow-up"}
            {successCount === 1 ? "" : "s"} added to {isClient ? "History" : "Activity"}. Add another
            below.
          </Text>
        </View>
      ) : null}
    </AppCard>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: theme.spacing(3),
    paddingVertical: theme.spacing(4),
    paddingHorizontal: theme.spacing(4),
    borderColor: theme.colors.primaryLight,
    backgroundColor: "#FAFFFE"
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2)
  },
  title: {
    fontSize: 17,
    fontWeight: "700",
    color: theme.colors.text
  },
  hint: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(4),
    lineHeight: 20
  },
  blockBanner: {
    marginBottom: theme.spacing(3),
    padding: theme.spacing(3),
    borderRadius: 10,
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FDE68A"
  },
  blockText: {
    fontSize: 13,
    color: "#78350F",
    lineHeight: 18
  },
  forceBanner: {
    marginBottom: theme.spacing(3),
    padding: theme.spacing(3),
    borderRadius: 10,
    backgroundColor: "#ECFDF5",
    borderWidth: 1,
    borderColor: "#A7F3D0"
  },
  forceText: {
    fontSize: 13,
    color: "#065F46",
    lineHeight: 18,
    fontWeight: "600"
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(2)
  },
  typeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(3)
  },
  purposeBlock: {
    marginBottom: theme.spacing(1)
  },
  typeChip: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(3),
    backgroundColor: theme.colors.surface
  },
  typeChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary
  },
  typeChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.text
  },
  typeChipTextActive: {
    color: "#FFFFFF"
  },
  fieldError: {
    fontSize: 12,
    color: theme.colors.error,
    marginTop: -theme.spacing(2),
    marginBottom: theme.spacing(2)
  },
  charCount: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: -theme.spacing(2),
    marginBottom: theme.spacing(3)
  },
  charCountWarn: {
    color: theme.colors.error
  },
  fileBlock: {
    marginBottom: theme.spacing(3),
    marginTop: theme.spacing(2)
  },
  fileName: {
    marginTop: theme.spacing(2),
    fontSize: 13,
    color: theme.colors.primary,
    fontWeight: "600"
  },
  fileHint: {
    marginTop: theme.spacing(1),
    marginBottom: theme.spacing(2),
    fontSize: 12,
    color: theme.colors.textSecondary
  },
  successBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(2),
    marginTop: theme.spacing(3),
    padding: theme.spacing(3),
    borderRadius: 10,
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#BBF7D0"
  },
  successText: {
    flex: 1,
    fontSize: 13,
    color: "#166534",
    fontWeight: "500"
  }
});
