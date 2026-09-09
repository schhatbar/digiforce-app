import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppButton } from "@components/ui/AppButton";
import { AppDatePicker } from "@components/ui/AppDatePicker";
import { AppTextInput } from "@components/ui/AppTextInput";
import { AppCard } from "@components/ui/AppCard";
import { FOLLOW_UP_TYPES, followUpUpdateLabel } from "@config/salesSpanco";
import { theme } from "@theme/theme";
import type { FollowUpType } from "@types/domain";
import {
  FOLLOW_UP_NOTES_MIN_LENGTH,
  getFollowUpNotesError
} from "@utils/leadActivityValidation";
import { useAppToast } from "@hooks/useAppToast";

function nowDate(): Date {
  return new Date();
}

export interface FollowUpFormSubmit {
  type: FollowUpType;
  notes: string;
  dueAt: string;
}

interface FollowUpFormProps {
  onSubmit: (payload: FollowUpFormSubmit) => Promise<void>;
  isSubmitting?: boolean;
  /** When true, show that scheduling today+ clears this overdue lead even if others remain. */
  clearingOverdue?: boolean;
}

/**
 * Schedule follow-up — matches web LeadFollowUpForm:
 * Type, Follow up date (now), typed update (min 200), Add to Activity.
 */
export const FollowUpForm: React.FC<FollowUpFormProps> = ({
  onSubmit,
  isSubmitting = false,
  clearingOverdue = false
}) => {
  const toast = useAppToast();
  const [followUpType, setFollowUpType] = useState<FollowUpType>("call");
  const [notes, setNotes] = useState("");
  const [dueAt, setDueAt] = useState<Date>(() => nowDate());
  const [dueError, setDueError] = useState<string | null>(null);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [successCount, setSuccessCount] = useState(0);

  const noteLen = notes.trim().length;
  const liveNotesError = useMemo(
    () => notesError || getFollowUpNotesError(notes, { required: false }),
    [notes, notesError]
  );
  const updateLabel = followUpUpdateLabel(followUpType);

  const resetForm = () => {
    setNotes("");
    setDueAt(nowDate());
    setFollowUpType("call");
    setNotesError(null);
    setDueError(null);
  };

  const handleSubmit = async () => {
    const nextErrors: { due?: string; notes?: string } = {};
    if (!dueAt || Number.isNaN(dueAt.getTime())) {
      nextErrors.due = "Follow up date is required.";
    }
    const notesErr = getFollowUpNotesError(notes, { required: true });
    if (notesErr) nextErrors.notes = notesErr;

    setDueError(nextErrors.due ?? null);
    setNotesError(nextErrors.notes ?? null);
    const first = nextErrors.due || nextErrors.notes;
    if (first) {
      toast.error(first);
      return;
    }

    try {
      await onSubmit({
        type: followUpType,
        notes: notes.trim(),
        dueAt: dueAt.toISOString()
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
        <Text style={styles.title}>Schedule follow-up</Text>
      </View>
      <Text style={styles.hint}>
        {clearingOverdue
          ? "This lead is overdue — set Follow up date to today or later to clear it. Other overdue leads do not block this save."
          : "Adds this follow-up to Activity as soon as you save. The date starts at today and drives overdue on the board — move it out for a later follow-up."}
      </Text>

      <Text style={styles.label}>Type</Text>
      <View style={styles.typeRow}>
        {FOLLOW_UP_TYPES.map(type => (
          <Pressable
            key={type.value}
            style={[styles.typeChip, followUpType === type.value && styles.typeChipActive]}
            onPress={() => setFollowUpType(type.value)}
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

      <AppDatePicker
        label="Follow up date *"
        value={dueAt}
        onChange={date => {
          setDueAt(date);
          if (dueError) setDueError(null);
        }}
        mode="datetime"
        error={dueError ?? undefined}
      />

      <AppTextInput
        label={`${updateLabel} * (min ${FOLLOW_UP_NOTES_MIN_LENGTH} characters)`}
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
      <Text
        style={[
          styles.charCount,
          noteLen > 0 && noteLen < FOLLOW_UP_NOTES_MIN_LENGTH ? styles.charCountWarn : null
        ]}
      >
        {noteLen}/{FOLLOW_UP_NOTES_MIN_LENGTH} characters
      </Text>

      <AppButton
        label={isSubmitting ? "Saving…" : "Add to Activity"}
        onPress={() => void handleSubmit()}
        loading={isSubmitting}
      />

      {successCount > 0 ? (
        <View style={styles.successBanner}>
          <Ionicons name="checkmark-circle" size={18} color={theme.colors.success} />
          <Text style={styles.successText}>
            {successCount} follow-up{successCount === 1 ? "" : "s"} added to Activity. Add another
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
  charCount: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: -theme.spacing(2),
    marginBottom: theme.spacing(3)
  },
  charCountWarn: {
    color: theme.colors.error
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
