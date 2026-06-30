import React, { useCallback, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { scheduleInterview } from "@api/interviewsApi";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { AppDatePicker } from "@components/ui/AppDatePicker";
import { AppTextInput } from "@components/ui/AppTextInput";
import { KeyboardAwareScrollView } from "@components/ui/KeyboardAwareScrollView";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import type { RootStackParamList } from "@navigation/routes";
import { formatDateTimeIso } from "@utils/dateFormat";
import { theme } from "@theme/theme";

const INTERVIEW_TYPES = ["Phone", "Video", "In-person", "Technical", "HR"] as const;
type InterviewType = (typeof INTERVIEW_TYPES)[number];

export const ScheduleInterviewScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, "ScheduleInterview">>();

  const [applicationId, setApplicationId] = useState(route.params?.applicationId ?? "");
  const [scheduledAt, setScheduledAt] = useState<Date | null>(null);
  const [type, setType] = useState<InterviewType>("Video");
  const [duration, setDuration] = useState("60");
  const [round, setRound] = useState("1");
  const [location, setLocation] = useState("");
  const [meetingLink, setMeetingLink] = useState("");
  const [notes, setNotes] = useState("");

  const scheduleMutation = useMutationFeedback({
    mutationFn: () =>
      scheduleInterview({
        applicationId: applicationId.trim(),
        scheduledAt: formatDateTimeIso(scheduledAt as Date),
        type,
        duration: Number(duration) || undefined,
        round: Number(round) || undefined,
        location: location.trim() || undefined,
        meetingLink: meetingLink.trim() || undefined,
        notes: notes.trim() || undefined
      }),
    successMessage: "Interview scheduled",
    onSuccess: () => navigation.goBack()
  });

  const handleSubmit = useCallback(() => {
    if (!applicationId.trim()) {
      Alert.alert("Validation", "Application ID is required.");
      return;
    }
    if (scheduledAt == null) {
      Alert.alert("Validation", "Scheduled date and time are required.");
      return;
    }
    scheduleMutation.mutate(undefined);
  }, [applicationId, scheduleMutation, scheduledAt]);

  return (
    <ScreenLayout variant="content">
      <KeyboardAwareScrollView
        contentContainerStyle={styles.content}
      >
        <ScreenHeader
          title="Schedule interview"
          subtitle="Book a new interview slot"
          icon="calendar-outline"
        />

        <AppCard>
          <AppTextInput
            label="Application ID *"
            value={applicationId}
            onChangeText={setApplicationId}
            autoCapitalize="none"
          />

          <AppDatePicker
            label="Scheduled at *"
            value={scheduledAt}
            onChange={setScheduledAt}
            mode="datetime"
            minimumDate={new Date()}
          />

          <Text style={styles.fieldLabel}>Type</Text>
          <View style={styles.chipRow}>
            {INTERVIEW_TYPES.map(option => {
              const active = type === option;
              return (
                <Pressable
                  key={option}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setType(option)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{option}</Text>
                </Pressable>
              );
            })}
          </View>

          <AppTextInput
            label="Duration (minutes)"
            value={duration}
            onChangeText={setDuration}
            keyboardType="number-pad"
          />
          <AppTextInput
            label="Round"
            value={round}
            onChangeText={setRound}
            keyboardType="number-pad"
          />
          <AppTextInput label="Location" value={location} onChangeText={setLocation} />
          <AppTextInput
            label="Meeting link"
            value={meetingLink}
            onChangeText={setMeetingLink}
            autoCapitalize="none"
            keyboardType="url"
          />
          <AppTextInput label="Notes" value={notes} onChangeText={setNotes} multiline />

          <AppButton
            label="Schedule interview"
            onPress={handleSubmit}
            loading={scheduleMutation.isPending}
          />
        </AppCard>
      </KeyboardAwareScrollView>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing(3)
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(1)
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2)
  },
  chip: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    backgroundColor: theme.colors.surface
  },
  chipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.text
  },
  chipTextActive: {
    color: "#FFFFFF"
  }
});
