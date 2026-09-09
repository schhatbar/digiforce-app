import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AppDatePicker } from "@components/ui/AppDatePicker";
import { AppTextInput } from "@components/ui/AppTextInput";
import { FormFieldStack } from "@components/ui/FormFieldStack";
import { LeadCityPicker, ReadonlyLocationFields } from "@components/sales/LeadCityPicker";
import { LeadServicePicker } from "@components/sales/LeadServicePicker";
import { MEETING_MODES } from "@config/salesLeadMeetingModes";
import { BRIEF_SUMMARY_MIN_LENGTH, CALLING_FEEDBACK_MIN_LENGTH } from "@utils/leadActivityValidation";
import { theme } from "@theme/theme";
import type { LeadType, MeetingMode } from "@types/domain";

function parseDate(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

function toIso(date: Date | null): string | undefined {
  if (!date) return undefined;
  return date.toISOString();
}

export interface LeadActivityFieldsValue {
  companyWebsite?: string;
  meetingAt?: string | null;
  firstCallAt?: string | null;
  followUpAt?: string | null;
  meetingMode?: MeetingMode | null;
  location?: string;
  state?: string;
  country?: string;
  briefSummary?: string;
  callingFeedback?: string;
  productPitch?: string;
  notes?: string;
}

interface LeadActivityFieldsFormProps {
  leadType: LeadType;
  value: LeadActivityFieldsValue;
  onChange: (patch: Partial<LeadActivityFieldsValue>) => void;
  showNotes?: boolean;
  companyWebsiteError?: string | null;
  briefSummaryError?: string | null;
}

export const LeadActivityFieldsForm: React.FC<LeadActivityFieldsFormProps> = ({
  leadType,
  value,
  onChange,
  showNotes = true,
  companyWebsiteError,
  briefSummaryError
}) => {
  const briefLength = value.briefSummary?.trim().length ?? 0;
  const callingLength = value.callingFeedback?.trim().length ?? 0;

  if (leadType === "meeting") {
    return (
      <FormFieldStack>
        <AppTextInput
          label="Company website"
          value={value.companyWebsite ?? ""}
          onChangeText={text => onChange({ companyWebsite: text })}
          autoCapitalize="none"
          keyboardType="url"
          stacked
          error={companyWebsiteError ?? undefined}
        />
        <AppDatePicker
          label="Date of meeting *"
          value={parseDate(value.meetingAt)}
          onChange={date => onChange({ meetingAt: toIso(date) ?? null })}
          stacked
        />
        <View>
          <Text style={styles.fieldLabel}>Mode of meeting</Text>
          <View style={styles.chipRow}>
            {MEETING_MODES.map(mode => {
              const active = value.meetingMode === mode.value;
              return (
                <Pressable
                  key={mode.value}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => onChange({ meetingMode: mode.value })}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{mode.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <LeadCityPicker
          value={value.location ?? ""}
          state={value.state ?? ""}
          country={value.country ?? ""}
          onChange={selection =>
            onChange({
              location: selection.city,
              state: selection.state,
              country: selection.country
            })
          }
        />
        <ReadonlyLocationFields state={value.state} country={value.country} />
        <AppTextInput
          label={`Meeting feedback * (min ${BRIEF_SUMMARY_MIN_LENGTH} characters)`}
          value={value.briefSummary ?? ""}
          onChangeText={text => onChange({ briefSummary: text })}
          multiline
          stacked
          error={briefSummaryError ?? undefined}
        />
        <Text
          style={[
            styles.charCount,
            briefLength > 0 && briefLength < BRIEF_SUMMARY_MIN_LENGTH ? styles.charCountWarn : null
          ]}
        >
          {briefLength}/{BRIEF_SUMMARY_MIN_LENGTH} characters
        </Text>
        <AppDatePicker
          label="Follow-up date"
          value={parseDate(value.followUpAt)}
          onChange={date => onChange({ followUpAt: toIso(date) ?? null })}
          stacked
        />
        <LeadServicePicker
          value={value.productPitch ?? ""}
          onChange={service => onChange({ productPitch: service })}
        />
        {showNotes ? (
          <AppTextInput
            label="Additional notes"
            value={value.notes ?? ""}
            onChangeText={text => onChange({ notes: text })}
            multiline
            stacked
          />
        ) : null}
      </FormFieldStack>
    );
  }

  return (
    <FormFieldStack>
      <AppDatePicker
        label="Date of call"
        value={parseDate(value.firstCallAt)}
        onChange={date => onChange({ firstCallAt: toIso(date) ?? null })}
        stacked
      />
      <LeadCityPicker
        value={value.location ?? ""}
        state={value.state ?? ""}
        country={value.country ?? ""}
        onChange={selection =>
          onChange({
            location: selection.city,
            state: selection.state,
            country: selection.country
          })
        }
      />
      <ReadonlyLocationFields state={value.state} country={value.country} />
      <AppTextInput
        label={`Calling feedback * (min ${CALLING_FEEDBACK_MIN_LENGTH} characters)`}
        value={value.callingFeedback ?? ""}
        onChangeText={text => onChange({ callingFeedback: text })}
        multiline
        stacked
      />
      <Text
        style={[
          styles.charCount,
          callingLength > 0 && callingLength < CALLING_FEEDBACK_MIN_LENGTH ? styles.charCountWarn : null
        ]}
      >
        {callingLength}/{CALLING_FEEDBACK_MIN_LENGTH} characters
      </Text>
      <AppDatePicker
        label="Follow-up date"
        value={parseDate(value.followUpAt)}
        onChange={date => onChange({ followUpAt: toIso(date) ?? null })}
        stacked
      />
      <LeadServicePicker
        value={value.productPitch ?? ""}
        onChange={service => onChange({ productPitch: service })}
      />
      {showNotes ? (
        <AppTextInput
          label="Additional notes"
          value={value.notes ?? ""}
          onChangeText={text => onChange({ notes: text })}
          multiline
          stacked
        />
      ) : null}
    </FormFieldStack>
  );
};

const styles = StyleSheet.create({
  fieldLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: theme.colors.text,
    marginBottom: theme.spacing(2)
  },
  charCount: {
    marginTop: -theme.spacing(2),
    marginBottom: theme.spacing(2),
    fontSize: 12,
    color: theme.colors.textSecondary
  },
  charCountWarn: {
    color: theme.colors.error
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing(2)
  },
  chip: {
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface
  },
  chipActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight
  },
  chipText: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.textSecondary
  },
  chipTextActive: {
    color: theme.colors.primaryDark
  }
});
