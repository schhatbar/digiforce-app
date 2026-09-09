import React from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  FollowUpForm,
  type FollowUpFormSubmit
} from "@components/sales/FollowUpForm";
import { theme } from "@theme/theme";

interface LeadFollowUpsPanelProps {
  canManage?: boolean;
  isSubmitting?: boolean;
  clearingOverdue?: boolean;
  onSubmitFollowUp: (payload: FollowUpFormSubmit) => Promise<void>;
}

/**
 * Lead detail Follow-ups tab — schedule only (same as web).
 * Saved follow-ups appear on the Activity tab, not as an open-task list here.
 */
export const LeadFollowUpsPanel: React.FC<LeadFollowUpsPanelProps> = ({
  canManage = false,
  isSubmitting = false,
  clearingOverdue = false,
  onSubmitFollowUp
}) => {
  if (!canManage) {
    return (
      <Text style={styles.readonlyHint}>
        You need permission to schedule follow-ups. Saved entries appear on the Activity tab.
      </Text>
    );
  }

  return (
    <View style={styles.wrap}>
      <FollowUpForm
        isSubmitting={isSubmitting}
        clearingOverdue={clearingOverdue}
        onSubmit={onSubmitFollowUp}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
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
