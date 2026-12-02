import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { AppButton } from "@components/ui/AppButton";
import { AppTextInput } from "@components/ui/AppTextInput";
import { BottomSheetModal } from "@components/ui/BottomSheetModal";
import { MANUAL_COMPLETE_NOTES_MIN } from "@utils/salesMeetingVisit";
import { theme } from "@theme/theme";
import type { SalesFollowUp } from "@types/domain";

type Props = {
  visible: boolean;
  followUp?: SalesFollowUp | null;
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (payload: { notes: string; endAddress: string }) => void | Promise<void>;
};

export function ManualCompleteMeetingSheet({
  visible,
  followUp,
  submitting = false,
  onClose,
  onSubmit
}: Props) {
  const [notes, setNotes] = useState("");
  const [endAddress, setEndAddress] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ notes?: string; endAddress?: string }>({});

  useEffect(() => {
    if (!visible) return;
    setNotes("");
    setEndAddress("");
    setFieldErrors({});
  }, [visible, followUp?.id]);

  const validate = () => {
    const next: { notes?: string; endAddress?: string } = {};
    const trimmedNotes = notes.trim();
    const trimmedAddress = endAddress.trim();
    if (!trimmedNotes) next.notes = "Describe how the meeting ended.";
    else if (trimmedNotes.length < MANUAL_COMPLETE_NOTES_MIN) {
      next.notes = `Description must be at least ${MANUAL_COMPLETE_NOTES_MIN} characters.`;
    }
    if (!trimmedAddress) next.endAddress = "Enter the location where you ended the meeting.";
    setFieldErrors(next);
    if (next.notes || next.endAddress) return null;
    return { notes: trimmedNotes, endAddress: trimmedAddress };
  };

  return (
    <BottomSheetModal
      visible={visible}
      onClose={submitting ? () => undefined : onClose}
      title="End meeting"
      scrollable
      maxHeight="80%"
    >
      <Text style={styles.hint}>
        A manager allowed you to end this meeting from anywhere. Enter the place and what happened.
        You do not need to be within 200m of the start pin.
      </Text>
      <View style={styles.fields}>
        <AppTextInput
          label="End location"
          value={endAddress}
          error={fieldErrors.endAddress}
          placeholder="Office, client site, or other place"
          stacked
          onChangeText={value => {
            setEndAddress(value);
            setFieldErrors(prev => ({ ...prev, endAddress: undefined }));
          }}
        />
        <AppTextInput
          label="What happened"
          value={notes}
          error={fieldErrors.notes}
          placeholder="Why you ended away from the start pin"
          stacked
          multiline
          numberOfLines={4}
          onChangeText={value => {
            setNotes(value);
            setFieldErrors(prev => ({ ...prev, notes: undefined }));
          }}
        />
      </View>
      <AppButton
        label={submitting ? "Ending..." : "End meeting"}
        loading={submitting}
        disabled={submitting}
        onPress={() => {
          const payload = validate();
          if (!payload) return;
          void onSubmit(payload);
        }}
      />
      <AppButton label="Cancel" variant="outline" disabled={submitting} onPress={onClose} style={styles.cancel} />
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  hint: {
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(3)
  },
  fields: {
    gap: theme.spacing(2),
    marginBottom: theme.spacing(3)
  },
  cancel: {
    marginTop: theme.spacing(2)
  }
});
