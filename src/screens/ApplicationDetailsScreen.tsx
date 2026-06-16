import React, { useCallback, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  Linking
} from "react-native";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AppCard } from "@components/ui/AppCard";
import { StatusChip } from "@components/ui/StatusChip";
import { Tag as TagComponent } from "@components/ui/Tag";
import { Avatar } from "@components/ui/Avatar";
import { ApplicationStatusPicker } from "@components/ApplicationStatusPicker";
import { CommentItem } from "@components/CommentItem";
import { CommentInput } from "@components/CommentInput";
import {
  getApplicationById,
  listComments,
  addComment,
  updateApplicationStage
} from "@api/applicationsApi";
import type { RootStackParamList } from "@navigation/AppNavigator";
import type { ApplicationStage } from "@types/domain";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { theme } from "@theme/theme";

type DetailsRoute = RouteProp<RootStackParamList, "ApplicationDetails">;

export const ApplicationDetailsScreen: React.FC = () => {
  const route = useRoute<DetailsRoute>();
  const { applicationId } = route.params;
  const queryClient = useQueryClient();
  const { insets } = useLayoutInsets();
  const [activeTab, setActiveTab] = useState<"overview" | "comments">(
    "overview"
  );

  const { data: application, isLoading } = useQuery({
    queryKey: ["application", applicationId],
    queryFn: () => getApplicationById(applicationId)
  });

  const { data: comments = [] } = useQuery({
    queryKey: ["comments", applicationId],
    queryFn: () => listComments(applicationId),
    enabled: applicationId != null && applicationId !== ""
  });

  const addCommentMutation = useMutation({
    mutationFn: (body: string) => addComment(applicationId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["comments", applicationId] });
    }
  });

  const updateStageMutation = useMutation({
    mutationFn: ({ stage, note }: { stage: ApplicationStage; note?: string }) =>
      updateApplicationStage(applicationId, stage, note),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["application", applicationId] });
      void queryClient.invalidateQueries({ queryKey: ["applications"] });
    }
  });

  const handleStageChange = useCallback(
    (stage: ApplicationStage) => {
      updateStageMutation.mutate({ stage });
    },
    [updateStageMutation]
  );

  const handleAddComment = useCallback(
    (body: string) => {
      return addCommentMutation.mutateAsync(body);
    },
    [addCommentMutation]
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

  const { candidate, job, stage, tags, owner } = application;
  const resumeUrl = candidate.resumeUrl;

  return (
    <ScreenLayout variant="content">
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
      <AppCard>
        <View style={styles.header}>
          <Avatar
            name={candidate.name}
            avatarUrl={candidate.avatarUrl}
            size={56}
          />
          <View style={styles.headerText}>
            <Text style={styles.name}>{candidate.name}</Text>
            <Text style={styles.job}>{job.title}</Text>
            <StatusChip stage={stage} />
          </View>
        </View>
        <View style={styles.meta}>
          {candidate.email != null && candidate.email !== "" ? (
            <Text style={styles.metaRow}>Email: {candidate.email}</Text>
          ) : null}
          {candidate.phone != null && candidate.phone !== "" ? (
            <Text style={styles.metaRow}>Phone: {candidate.phone}</Text>
          ) : null}
          {candidate.location != null && candidate.location !== "" ? (
            <Text style={styles.metaRow}>Location: {candidate.location}</Text>
          ) : null}
          {owner != null ? (
            <Text style={styles.metaRow}>Owner: {owner.name}</Text>
          ) : null}
        </View>
        {tags.length > 0 ? (
          <View style={styles.tags}>
            {tags.map((tag) => (
              <TagComponent key={tag.id} tag={tag} />
            ))}
          </View>
        ) : null}
      </AppCard>

      <ApplicationStatusPicker
        value={stage}
        onSelect={handleStageChange}
      />

      {resumeUrl != null && resumeUrl !== "" ? (
        <AppCard>
          <Text
            style={styles.link}
            onPress={() => openResume(resumeUrl)}
          >
            View resume
          </Text>
        </AppCard>
      ) : null}

      <View style={styles.tabs}>
        <View
          style={[
            styles.tab,
            activeTab === "overview" && styles.tabActive
          ]}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === "overview" && styles.tabTextActive
            ]}
            onPress={() => setActiveTab("overview")}
          >
            Overview
          </Text>
        </View>
        <View
          style={[
            styles.tab,
            activeTab === "comments" && styles.tabActive
          ]}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === "comments" && styles.tabTextActive
            ]}
            onPress={() => setActiveTab("comments")}
          >
            Comments
          </Text>
        </View>
      </View>

      {activeTab === "overview" ? (
        <AppCard>
          <Text style={styles.sectionTitle}>Experience</Text>
          {candidate.yearsOfExperience != null ? (
            <Text style={styles.body}>
              Years of experience: {candidate.yearsOfExperience}
            </Text>
          ) : null}
          {candidate.currentCompany != null &&
          candidate.currentCompany !== "" ? (
            <Text style={styles.body}>
              Current company: {candidate.currentCompany}
            </Text>
          ) : null}
        </AppCard>
      ) : (
        <AppCard>
          <Text style={styles.sectionTitle}>Comments</Text>
          {comments.length === 0 ? (
            <Text style={styles.muted}>No comments yet.</Text>
          ) : (
            comments.map((c) => <CommentItem key={c.id} comment={c} />)
          )}
          <CommentInput
            onSubmit={handleAddComment}
            submitting={addCommentMutation.isPending}
          />
        </AppCard>
      )}
    </ScrollView>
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
  meta: {
    marginBottom: theme.spacing(2)
  },
  metaRow: {
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: theme.spacing(1)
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
  tabs: {
    flexDirection: "row",
    marginTop: theme.spacing(3),
    marginBottom: theme.spacing(2)
  },
  tab: {
    paddingVertical: theme.spacing(2),
    paddingHorizontal: theme.spacing(4),
    marginRight: theme.spacing(2),
    borderRadius: 8,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  tabActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.text
  },
  tabTextActive: {
    color: "#FFFFFF"
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: theme.colors.text,
    marginBottom: theme.spacing(2)
  },
  body: {
    fontSize: 14,
    color: theme.colors.text,
    marginBottom: theme.spacing(1)
  },
  muted: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    fontStyle: "italic",
    marginBottom: theme.spacing(2)
  }
});
