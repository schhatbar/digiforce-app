import React, { useCallback } from "react";
import { StyleSheet, Text, View, Linking } from "react-native";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppCard } from "@components/ui/AppCard";
import { LabelValueRow } from "@components/ui/LabelValueRow";
import { StatusChip } from "@components/ui/StatusChip";
import { Tag as TagComponent } from "@components/ui/Tag";
import { Avatar } from "@components/ui/Avatar";
import { ApplicationStatusPicker } from "@components/ApplicationStatusPicker";
import { getApplicationById, updateApplicationStatus } from "@api/applicationsApi";
import type { RootStackParamList } from "@navigation/routes";
import type { ApplicationStage } from "@types/domain";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { theme } from "@theme/theme";

type DetailsRoute = RouteProp<RootStackParamList, "ApplicationDetails">;

export const ApplicationDetailsScreen: React.FC = () => {
  const route = useRoute<DetailsRoute>();
  const { applicationId } = route.params;
  const queryClient = useQueryClient();

  const { data: application, isLoading } = useQuery({
    queryKey: ["application", applicationId],
    queryFn: () => getApplicationById(applicationId)
  });

  const updateStatusMutation = useMutation({
    mutationFn: (status: string) => updateApplicationStatus(applicationId, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["application", applicationId] });
      void queryClient.invalidateQueries({ queryKey: ["applications"] });
    }
  });

  const handleStageChange = useCallback(
    (stage: ApplicationStage) => {
      updateStatusMutation.mutate(stage);
    },
    [updateStatusMutation]
  );

  const openResume = useCallback((url: string | null | undefined) => {
    if (url != null && url !== "") {
      void Linking.openURL(url);
    }
  }, []);

  if (isLoading || application == null) {
    return (
      <ScreenLayout variant="content">
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  const { candidate, job, stage, tags, owner, status } = application;
  const resumeUrl = candidate.resumeUrl;

  return (
    <ScreenLayout variant="content">
      <ScreenScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <AppCard>
          <View style={styles.header}>
            <Avatar name={candidate.name} avatarUrl={candidate.avatarUrl} size={56} />
            <View style={styles.headerText}>
              <Text style={styles.name}>{candidate.name}</Text>
              <Text style={styles.job}>{job.title}</Text>
              <StatusChip stage={stage} />
            </View>
          </View>
          <LabelValueRow label="Email" value={candidate.email} />
          <LabelValueRow
            label="Phone"
            value={candidate.phone}
          />
          <LabelValueRow label="Location" value={candidate.location} />
          {owner != null ? <LabelValueRow label="Owner" value={owner.name} /> : null}
          <LabelValueRow label="Status" value={status} isLast />
          {tags.length > 0 ? (
            <View style={styles.tags}>
              {tags.map(tag => (
                <TagComponent key={tag.id} tag={tag} />
              ))}
            </View>
          ) : null}
        </AppCard>

        <ApplicationStatusPicker value={stage} onSelect={handleStageChange} />

        {resumeUrl ? (
          <AppCard>
            <Text style={styles.link} onPress={() => openResume(resumeUrl)}>
              View resume
            </Text>
          </AppCard>
        ) : null}

        <AppCard>
          <Text style={styles.sectionTitle}>Experience</Text>
          <LabelValueRow
            label="Years of experience"
            value={
              candidate.yearsOfExperience != null ? String(candidate.yearsOfExperience) : undefined
            }
          />
          <LabelValueRow
            label="Current company"
            value={candidate.currentCompany}
            isLast
          />
        </AppCard>
      </ScreenScrollView>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  content: {
    padding: theme.spacing(3),
    paddingBottom: theme.spacing(6)
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: theme.spacing(3)
  },
  headerText: {
    marginLeft: theme.spacing(3),
    flex: 1
  },
  name: {
    fontSize: 20,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(1)
  },
  job: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(2)
  },
  tags: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: theme.spacing(1)
  },
  link: {
    fontSize: 16,
    color: theme.colors.primary,
    fontWeight: "600"
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: theme.colors.text,
    marginBottom: theme.spacing(2)
  }
});
