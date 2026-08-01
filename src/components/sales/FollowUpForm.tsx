import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppButton } from "@components/ui/AppButton";
import { AppDatePicker } from "@components/ui/AppDatePicker";
import { AppTextInput } from "@components/ui/AppTextInput";
import { AppCard } from "@components/ui/AppCard";
import { LeadTypeBadge } from "@components/sales/LeadTypeBadge";
import { LeadStagePicker } from "@components/sales/LeadStagePicker";
import { StageBadge } from "@components/sales/StageBadge";
import { DEFAULT_LEAD_TYPE, LEAD_TYPES } from "@config/salesLeadTypes";
import { FOLLOW_UP_TYPES } from "@config/salesSpanco";
import { getAllowedTargetStages } from "@utils/salesPipelineStage";
import { theme } from "@theme/theme";
import type { FollowUpType, LeadType, SpancoStage } from "@types/domain";

type DuePreset = "today" | "tomorrow" | "3days" | "week" | "custom";

const DUE_PRESETS: { id: DuePreset; label: string; days: number }[] = [
  { id: "today", label: "Today", days: 0 },
  { id: "tomorrow", label: "Tomorrow", days: 1 },
  { id: "3days", label: "In 3 days", days: 3 },
  { id: "week", label: "In 1 week", days: 7 }
];

function addDays(base: Date, days: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  d.setHours(10, 0, 0, 0);
  return d;
}

function toIsoFromPreset(preset: DuePreset, customDate: Date | null): string {
  if (preset === "custom" && customDate != null) {
    const parsed = new Date(customDate);
    parsed.setHours(10, 0, 0, 0);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  const match = DUE_PRESETS.find(p => p.id === preset);
  const days = match?.days ?? 0;
  return addDays(new Date(), days).toISOString();
}

export interface FollowUpFormSubmit {
  type: FollowUpType;
  leadType: LeadType;
  stage: SpancoStage;
  notes?: string;
  dueAt: string;
  completeImmediately: boolean;
}

interface FollowUpFormProps {
  onSubmit: (payload: FollowUpFormSubmit) => Promise<void>;
  isSubmitting?: boolean;
  leadType: LeadType;
  stage: SpancoStage;
  canEditLeadType?: boolean;
  canEditStage?: boolean;
}

export const FollowUpForm: React.FC<FollowUpFormProps> = ({
  onSubmit,
  isSubmitting = false,
  leadType: leadTypeProp,
  stage: stageProp,
  canEditLeadType = false,
  canEditStage = false
}) => {
  const [followUpType, setFollowUpType] = useState<FollowUpType>("call");
  const [leadType, setLeadType] = useState<LeadType>(leadTypeProp ?? DEFAULT_LEAD_TYPE);
  const [stage, setStage] = useState<SpancoStage>(stageProp);
  const [notes, setNotes] = useState("");
  const [duePreset, setDuePreset] = useState<DuePreset>("today");
  const [customDate, setCustomDate] = useState<Date | null>(null);
  const [successCount, setSuccessCount] = useState(0);
  const allowedStageOptions = useMemo(() => getAllowedTargetStages(stageProp), [stageProp]);

  React.useEffect(() => {
    setLeadType(leadTypeProp ?? DEFAULT_LEAD_TYPE);
  }, [leadTypeProp]);

  React.useEffect(() => {
    setStage(stageProp);
  }, [stageProp]);

  const duePreview = useMemo(
    () => new Date(toIsoFromPreset(duePreset, customDate)).toLocaleString(),
    [duePreset, customDate]
  );

  const resetForm = () => {
    setNotes("");
    setDuePreset("today");
    setCustomDate(null);
    setLeadType(leadTypeProp ?? DEFAULT_LEAD_TYPE);
    setStage(stageProp);
  };

  const handleSubmit = async (completeImmediately: boolean) => {
    await onSubmit({
      type: followUpType,
      leadType,
      stage,
      notes: notes.trim() || undefined,
      dueAt: toIsoFromPreset(duePreset, customDate),
      completeImmediately
    });
    setSuccessCount(c => c + 1);
    resetForm();
  };

  return (
    <AppCard style={styles.card}>
      <View style={styles.titleRow}>
        <Ionicons name="chatbubbles-outline" size={20} color={theme.colors.primary} />
        <Text style={styles.title}>Log follow-up</Text>
      </View>
      <Text style={styles.hint}>Add as many follow-ups as you need — each one is saved separately.</Text>

      {canEditLeadType || canEditStage ? (
        <>
          <Text style={styles.label}>Lead type</Text>
          {canEditLeadType ? (
            <View style={styles.typeRow}>
              {LEAD_TYPES.map(type => (
                <Pressable
                  key={type.code}
                  style={[styles.typeChip, leadType === type.code && styles.typeChipActive]}
                  onPress={() => setLeadType(type.code)}
                >
                  <Text
                    style={[
                      styles.typeChipText,
                      leadType === type.code && styles.typeChipTextActive
                    ]}
                  >
                    {type.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : (
            <View style={styles.readonlyLeadType}>
              <LeadTypeBadge type={leadType} />
            </View>
          )}

          {canEditStage ? (
            <LeadStagePicker
              label="Stage"
              value={stage}
              onSelect={setStage}
              disabled={isSubmitting}
              allowedStages={allowedStageOptions}
            />
          ) : (
            <View style={styles.readonlyField}>
              <Text style={styles.label}>Stage</Text>
              <StageBadge stage={stage} />
            </View>
          )}
        </>
      ) : null}

      <Text style={styles.label}>Follow-up type</Text>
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

      <Text style={styles.label}>Due date</Text>
      <View style={styles.typeRow}>
        {DUE_PRESETS.map(preset => (
          <Pressable
            key={preset.id}
            style={[styles.typeChip, duePreset === preset.id && styles.typeChipActive]}
            onPress={() => setDuePreset(preset.id)}
          >
            <Text
              style={[
                styles.typeChipText,
                duePreset === preset.id && styles.typeChipTextActive
              ]}
            >
              {preset.label}
            </Text>
          </Pressable>
        ))}
        <Pressable
          style={[styles.typeChip, duePreset === "custom" && styles.typeChipActive]}
          onPress={() => setDuePreset("custom")}
        >
          <Text
            style={[styles.typeChipText, duePreset === "custom" && styles.typeChipTextActive]}
          >
            Custom
          </Text>
        </Pressable>
      </View>

      {duePreset === "custom" ? (
        <AppDatePicker
          label="Custom date"
          value={customDate}
          onChange={setCustomDate}
          minimumDate={new Date()}
        />
      ) : (
        <Text style={styles.duePreview}>Scheduled for: {duePreview}</Text>
      )}

      <AppTextInput
        label="Notes"
        value={notes}
        onChangeText={setNotes}
        multiline
        placeholder="What was discussed? Next steps?"
      />

      <View style={styles.actions}>
        <AppButton
          label={isSubmitting ? "Saving..." : "Schedule follow-up"}
          onPress={() => void handleSubmit(false)}
          loading={isSubmitting}
        />
        <View style={styles.secondaryBtn}>
          <AppButton
            label="Log & mark done"
            variant="outline"
            onPress={() => void handleSubmit(true)}
            loading={isSubmitting}
          />
        </View>
      </View>

      {successCount > 0 ? (
        <View style={styles.successBanner}>
          <Ionicons name="checkmark-circle" size={18} color={theme.colors.success} />
          <Text style={styles.successText}>
            {successCount} follow-up{successCount === 1 ? "" : "s"} added. Add another below.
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
    marginBottom: theme.spacing(4)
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
  duePreview: {
    fontSize: 13,
    color: theme.colors.primaryDark,
    fontWeight: "500",
    marginBottom: theme.spacing(4)
  },
  readonlyLeadType: {
    marginBottom: theme.spacing(4)
  },
  readonlyField: {
    marginBottom: theme.spacing(4)
  },
  actions: {
    marginTop: theme.spacing(2),
    gap: theme.spacing(3)
  },
  secondaryBtn: {
    marginTop: theme.spacing(1),
    opacity: 0.92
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
