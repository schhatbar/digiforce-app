import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from "react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { AppCard } from "@components/ui/AppCard";
import { AppButton } from "@components/ui/AppButton";
import { KeyboardAwareScrollView } from "@components/ui/KeyboardAwareScrollView";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { SegmentedTabs } from "@components/ui/SegmentedTabs";
import { LeadStagePicker } from "@components/sales/LeadStagePicker";
import { LeadTypePicker } from "@components/sales/LeadTypePicker";
import { LeadTypeBadge } from "@components/sales/LeadTypeBadge";
import { FollowUpListItem } from "@components/sales/FollowUpListItem";
import { LeadProposalsPanel } from "@components/sales/LeadProposalsPanel";
import {
  LeadActivityFieldsForm,
  type LeadActivityFieldsValue
} from "@components/sales/LeadActivityFieldsForm";
import { StageBadge } from "@components/sales/StageBadge";
import { convertLead, getSalesLeadById, listFollowUps, patchLead, patchLeadStage } from "@api/salesApi";
import { getAllowedTargetStages, canTransitionLeadStage } from "@utils/salesPipelineStage";
import { formatLeadDateTime } from "@config/salesSpanco";
import { DEFAULT_LEAD_TYPE } from "@config/salesLeadTypes";
import { formatMeetingMode } from "@config/salesLeadMeetingModes";
import { formatAssigneesDisplay } from "@utils/mapSales";
import { getBucketColors, getFollowUpDisplayState } from "@utils/leadScheduleBucket";
import { saveActivityWithFollowUps } from "@utils/leadActivityFollowUp";
import { openPhoneContactActions } from "@utils/phoneContactActions";
import { getStageColor } from "@theme/stageColors";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { useAppToast } from "@hooks/useAppToast";
import { usePermissions } from "@hooks/usePermissions";
import { LabelValueRow } from "@components/ui/LabelValueRow";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import type { RootStackParamList } from "@navigation/routes";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { SalesFollowUp, LeadType, SpancoStage, SalesLead } from "@types/domain";
import { validateMeetingActivityFields } from "@utils/leadActivityValidation";
import { theme } from "@theme/theme";

type LeadDetailRoute = RouteProp<RootStackParamList, "LeadDetail">;

function isCompleted(followUp: SalesFollowUp): boolean {
  return followUp.completedAt != null && followUp.completedAt !== "";
}

function buildActivityDraft(lead: SalesLead): LeadActivityFieldsValue {
  return {
    companyWebsite: lead.companyWebsite ?? "",
    meetingAt: lead.meetingAt ?? null,
    firstCallAt: lead.firstCallAt ?? null,
    followUpAt: lead.followUpAt ?? null,
    meetingMode: lead.meetingMode ?? null,
    location: lead.location ?? "",
    state: lead.state ?? "",
    country: lead.country ?? "",
    briefSummary: lead.briefSummary ?? "",
    callingFeedback: lead.callingFeedback ?? "",
    productPitch: lead.productPitch ?? "",
    notes: lead.notes ?? ""
  };
}

function useLeadById(leadId: string) {
  const { data: lead = null, isLoading } = useQuery({
    queryKey: ["sales-lead", leadId],
    queryFn: () => getSalesLeadById(leadId),
    enabled: Boolean(leadId)
  });

  return { lead, isLoading };
}

function ActivityReadonlyFields({ lead }: { lead: SalesLead }) {
  return (
    <View style={styles.readonlyFields}>
      {lead.companyWebsite ? (
        <ReadonlyField label="Company website" value={lead.companyWebsite} />
      ) : null}
      {lead.meetingAt ? (
        <ReadonlyField label="Meeting date" value={formatLeadDateTime(lead.meetingAt)} />
      ) : null}
      {lead.meetingMode ? (
        <ReadonlyField label="Meeting mode" value={formatMeetingMode(lead.meetingMode)} />
      ) : null}
      {lead.firstCallAt ? (
        <ReadonlyField label="Call date" value={formatLeadDateTime(lead.firstCallAt)} />
      ) : null}
      {lead.followUpAt ? (
        <ReadonlyField label="Follow-up date" value={formatLeadDateTime(lead.followUpAt)} />
      ) : null}
      {lead.location ? <ReadonlyField label="City" value={lead.location} /> : null}
      {lead.state ? <ReadonlyField label="State" value={lead.state} /> : null}
      {lead.country ? <ReadonlyField label="Country" value={lead.country} /> : null}
      {lead.callingFeedback ? (
        <ReadonlyField label="Calling feedback" value={lead.callingFeedback} />
      ) : null}
      {lead.briefSummary ? (
        <ReadonlyField label="Brief summary of discussion" value={lead.briefSummary} />
      ) : null}
      {lead.productPitch ? (
        <ReadonlyField label="Service pitched" value={lead.productPitch} />
      ) : null}
      {lead.notes ? <ReadonlyField label="Notes" value={lead.notes} /> : null}
    </View>
  );
}

export const LeadDetailScreen: React.FC = () => {
  const route = useRoute<LeadDetailRoute>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { leadId } = route.params;
  const queryClient = useQueryClient();
  const { canManageLeads, canCreateFollowUp } = usePermissions();
  const [activeTab, setActiveTab] = useState<"activity" | "history">("activity");
  const [activityDraft, setActivityDraft] = useState<LeadActivityFieldsValue>({});
  const [activityErrors, setActivityErrors] = useState<{ companyWebsite?: string | null; briefSummary?: string | null }>({});
  const scrollRef = useRef<ScrollView>(null);

  const { lead, isLoading } = useLeadById(leadId);

  useEffect(() => {
    if (lead) {
      setActivityDraft(buildActivityDraft(lead));
    }
  }, [lead]);

  const { data: followUps = [], refetch: refetchFollowUps } = useQuery({
    queryKey: ["sales-follow-ups", leadId],
    queryFn: () => listFollowUps(leadId),
    enabled: leadId != null && leadId !== ""
  });

  const completedFollowUps = useMemo(
    () => followUps.filter(f => isCompleted(f)),
    [followUps]
  );

  const invalidate = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["sales-leads"] });
    void queryClient.invalidateQueries({ queryKey: ["sales-lead", leadId] });
    void queryClient.invalidateQueries({ queryKey: ["sales-follow-ups", leadId] });
    void queryClient.invalidateQueries({ queryKey: ["sales", "proposals", leadId] });
  }, [queryClient, leadId]);

  const toast = useAppToast();
  const resolvedLeadType = lead?.leadType ?? DEFAULT_LEAD_TYPE;

  const stageMutation = useMutationFeedback({
    mutationFn: (stage: SpancoStage) => patchLeadStage(leadId, stage),
    successMessage: "Stage updated",
    errorMessage: "Could not update stage",
    onSuccess: invalidate
  });

  const activityMutation = useMutationFeedback({
    mutationFn: () =>
      saveActivityWithFollowUps({
        leadId,
        leadType: resolvedLeadType,
        draft: activityDraft,
        canCreateFollowUp
      }),
    successMessage: "Activity saved successfully",
    errorMessage: "Could not save activity",
    onSuccess: () => {
      invalidate();
      void refetchFollowUps();
      void queryClient.invalidateQueries({ queryKey: ["sales-leads-booking-status"] });
      setActiveTab("history");
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ y: 0, animated: true });
      });
    }
  });

  const leadTypeMutation = useMutationFeedback({
    mutationFn: (nextType: LeadType) => patchLead(leadId, { leadType: nextType }),
    successMessage: "Lead type updated",
    errorMessage: "Could not update lead type",
    onSuccess: invalidate
  });

  const convertMutation = useMutationFeedback({
    mutationFn: () => convertLead(leadId),
    successMessage: "Lead converted to client",
    errorMessage: "Could not convert lead",
    onSuccess: result => {
      invalidate();
      Alert.alert("Converted", "Lead converted to client.", [
        {
          text: "View client",
          onPress: () => navigation.navigate("ClientDetail", { clientId: result.clientId })
        },
        { text: "OK" }
      ]);
    }
  });

  const handleSaveActivity = useCallback(() => {
    if (!canManageLeads) return;
    if (resolvedLeadType === "meeting" && !activityDraft.meetingAt) {
      toast.error("Date of meeting is required for meeting leads");
      return;
    }
    if (resolvedLeadType === "meeting") {
      const errors = validateMeetingActivityFields({
        companyWebsite: activityDraft.companyWebsite,
        briefSummary: activityDraft.briefSummary,
        requireBriefSummary: true
      });
      setActivityErrors(errors);
      if (errors.companyWebsite || errors.briefSummary) {
        toast.error(errors.briefSummary || errors.companyWebsite || "Fix activity field errors");
        return;
      }
    } else if (activityDraft.companyWebsite?.trim()) {
      const errors = validateMeetingActivityFields({
        companyWebsite: activityDraft.companyWebsite,
        requireBriefSummary: false
      });
      if (errors.companyWebsite) {
        setActivityErrors(errors);
        toast.error(errors.companyWebsite);
        return;
      }
    }
    setActivityErrors({});
    activityMutation.mutate(undefined);
  }, [canManageLeads, resolvedLeadType, activityDraft, activityMutation, toast]);

  const handleStageChange = useCallback(
    (stage: SpancoStage) => {
      if (!canManageLeads || lead == null) return;
      if (lead.status !== "open") {
        toast.error("Stage cannot be changed on a closed or won lead");
        return;
      }
      const check = canTransitionLeadStage(lead.stage, stage);
      if (!check.ok) {
        toast.error(check.message);
        return;
      }
      stageMutation.mutate(stage);
    },
    [canManageLeads, lead, stageMutation, toast]
  );

  const handleLeadTypeChange = useCallback(
    (nextType: LeadType) => {
      if (!canManageLeads) return;
      leadTypeMutation.mutate(nextType);
    },
    [canManageLeads, leadTypeMutation]
  );

  const allowedStageOptions = useMemo(
    () => getAllowedTargetStages(lead?.stage),
    [lead?.stage]
  );

  const followUpDisplay = useMemo(
    () => getFollowUpDisplayState(lead?.followUpAt ?? null, lead?.stage),
    [lead?.followUpAt, lead?.stage]
  );

  if (isLoading || lead == null) {
    return (
      <ScreenLayout variant="content">
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  const stageColors = getStageColor(lead.stage);
  const canChangeStage = canManageLeads && lead.status === "open";
  const scheduleColors =
    followUpDisplay.bucket !== "unset"
      ? getBucketColors(followUpDisplay.bucket as "past" | "today" | "future")
      : null;
  const heroAccent = followUpDisplay.isOverdue
    ? theme.colors.error
    : scheduleColors?.accent ?? stageColors.accent;

  return (
    <ScreenLayout variant="content">
      <KeyboardAwareScrollView
        outerScrollRef={scrollRef}
        style={styles.container}
        contentContainerStyle={styles.content}
      >
        <AppCard style={[styles.detailsCard, { borderLeftColor: heroAccent }]}>
          <Text style={styles.company}>{lead.companyName}</Text>
          <Text style={styles.subtitle}>{lead.contactName || "No client name"}</Text>

          <View style={styles.quickActions}>
            {lead.phone ? (
              <Pressable
                style={styles.quickBtn}
                onPress={() => openPhoneContactActions(lead.phone!)}
              >
                <Ionicons name="call-outline" size={18} color={theme.colors.primary} />
                <Text style={styles.quickBtnText}>Call</Text>
              </Pressable>
            ) : null}
            {lead.email ? (
              <Pressable
                style={styles.quickBtn}
                onPress={() => void Linking.openURL(`mailto:${lead.email}`)}
              >
                <Ionicons name="mail-outline" size={18} color={theme.colors.primary} />
                <Text style={styles.quickBtnText}>Email</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={styles.detailsFields}>
            <LabelValueRow
              label="Date"
              value={
                lead.createdFromTimestamp || lead.updatedAt
                  ? formatLeadDateTime(lead.createdFromTimestamp ?? lead.updatedAt ?? "")
                  : "—"
              }
            />
            <LabelValueRow label="Company" value={lead.companyName} />
            <LabelValueRow label="Client name" value={lead.contactName || "—"} />
            <LabelValueRow
              label="Phone"
              value={lead.phone || "—"}
              onValuePress={
                lead.phone ? () => openPhoneContactActions(lead.phone!) : undefined
              }
            />
            <LabelValueRow label="Email" value={lead.email || "—"} />
            {(lead.location || lead.state) ? (
              <LabelValueRow
                label="City"
                value={
                  [lead.location, lead.state].filter(part => part?.trim()).join(", ") || "—"
                }
              />
            ) : null}
            <LabelValueRow label="Owner" value={lead.owner?.name ?? "—"} />
            <LabelValueRow
              label="Assignees"
              value={formatAssigneesDisplay(lead)}
              isLast={lead.linkedClient == null}
            />
            {lead.linkedClient ? (
              <LabelValueRow
                label="Linked client"
                value={lead.linkedClient.companyName}
                isLast
              />
            ) : null}
          </View>

          {lead.followUpAt ? (
            <View style={styles.nextFollowUpRow}>
              <Ionicons
                name="calendar-outline"
                size={16}
                color={
                  followUpDisplay.isOverdue
                    ? theme.colors.error
                    : scheduleColors?.text ?? theme.colors.textSecondary
                }
              />
              <Text style={styles.nextFollowUpLabel}>
                {followUpDisplay.isOverdue ? "Overdue follow-up" : "Next follow-up"}
              </Text>
              <Text
                style={[
                  styles.nextFollowUpValue,
                  followUpDisplay.isOverdue
                    ? { color: theme.colors.error }
                    : scheduleColors
                      ? { color: scheduleColors.text }
                      : null
                ]}
              >
                {formatLeadDateTime(lead.followUpAt)}
              </Text>
            </View>
          ) : null}

          {canManageLeads && lead.status !== "converted" ? (
            <AppButton
              label={convertMutation.isPending ? "Converting..." : "Convert to client"}
              onPress={() =>
                Alert.alert("Convert lead", "Create a client from this lead?", [
                  { text: "Cancel", style: "cancel" },
                  { text: "Convert", onPress: () => convertMutation.mutate(undefined) }
                ])
              }
              loading={convertMutation.isPending}
              style={styles.heroActionButton}
            />
          ) : null}
        </AppCard>

        <AppCard style={styles.pipelineCard}>
          {canManageLeads ? (
            <>
              <LeadTypePicker
                value={lead.leadType ?? DEFAULT_LEAD_TYPE}
                onSelect={handleLeadTypeChange}
                disabled={leadTypeMutation.isPending}
              />
              <View style={styles.pipelineDivider} />
              <LeadStagePicker
                value={lead.stage}
                onSelect={handleStageChange}
                disabled={!canChangeStage || stageMutation.isPending}
                allowedStages={allowedStageOptions}
              />
            </>
          ) : (
            <>
              <View style={styles.readonlyPipelineRow}>
                <Text style={styles.infoLabel}>Lead type</Text>
                <LeadTypeBadge type={lead.leadType} />
              </View>
              <View style={styles.readonlyPipelineRow}>
                <Text style={styles.infoLabel}>SPANCO stage</Text>
                <StageBadge stage={lead.stage} />
              </View>
            </>
          )}
        </AppCard>

        <View style={styles.tabsWrap}>
          <SegmentedTabs
            activeId={activeTab}
            onChange={id => setActiveTab(id as "activity" | "history")}
            options={[
              { id: "activity", label: "Activity" },
              { id: "history", label: "History", badge: completedFollowUps.length }
            ]}
          />
        </View>

        {activeTab === "activity" ? (
          <AppCard style={styles.tabCard}>
            <View style={styles.activityHeader}>
              <View style={styles.activityHeaderText}>
                <Text style={styles.blockTitle}>Activity details</Text>
                <Text style={styles.blockHint}>
                  Fields change by lead type ({resolvedLeadType === "meeting" ? "Meeting" : "Call"})
                </Text>
              </View>
              <LeadTypeBadge type={resolvedLeadType} compact />
            </View>

            {canManageLeads ? (
              <>
                <LeadActivityFieldsForm
                  leadType={resolvedLeadType}
                  value={activityDraft}
                  onChange={patch => {
                    setActivityDraft(prev => ({ ...prev, ...patch }));
                    if (patch.companyWebsite !== undefined || patch.briefSummary !== undefined) {
                      setActivityErrors({});
                    }
                  }}
                  showNotes
                  companyWebsiteError={activityErrors.companyWebsite}
                  briefSummaryError={activityErrors.briefSummary}
                />
                <AppButton
                  label={activityMutation.isPending ? "Saving..." : "Save activity details"}
                  onPress={handleSaveActivity}
                  loading={activityMutation.isPending}
                  style={styles.formButton}
                />
              </>
            ) : (
              <ActivityReadonlyFields lead={lead} />
            )}
          </AppCard>
        ) : null}

        {activeTab === "history" ? (
          <View style={styles.section}>
            {completedFollowUps.length === 0 ? (
              <Text style={styles.emptyFollowUps}>No activity history yet.</Text>
            ) : (
              completedFollowUps.map(item => (
                <FollowUpListItem key={item.id} followUp={item} />
              ))
            )}
          </View>
        ) : null}

        <View style={styles.proposalsSection}>
          <LeadProposalsPanel
            leadId={leadId}
            leadCompanyName={lead.companyName}
            leadContactName={lead.contactName}
            leadEmail={lead.email}
            leadPhone={lead.phone}
          />
        </View>
      </KeyboardAwareScrollView>
    </ScreenLayout>
  );
};

function ReadonlyField({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.readonlyField}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoText, styles.readonlyValue]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  content: {
    padding: theme.spacing(3),
    paddingBottom: theme.spacing(8)
  },
  detailsCard: {
    borderLeftWidth: 4,
    marginBottom: theme.spacing(2),
    paddingVertical: theme.spacing(4),
    paddingHorizontal: theme.spacing(4)
  },
  detailsFields: {
    marginTop: theme.spacing(3)
  },
  tabsWrap: {
    marginBottom: theme.spacing(3)
  },
  tabCard: {
    paddingVertical: theme.spacing(4),
    paddingHorizontal: theme.spacing(4),
    marginBottom: theme.spacing(3)
  },
  pipelineCard: {
    marginBottom: theme.spacing(3),
    paddingVertical: theme.spacing(4),
    paddingHorizontal: theme.spacing(4)
  },
  formButton: {
    marginTop: theme.spacing(4)
  },
  heroActionButton: {
    marginTop: theme.spacing(3)
  },
  pipelineDivider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: theme.spacing(3)
  },
  readonlyPipelineRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing(2),
    paddingVertical: theme.spacing(2)
  },
  company: {
    fontSize: 22,
    fontWeight: "800",
    color: theme.colors.text,
    letterSpacing: -0.3
  },
  subtitle: {
    marginTop: 4,
    fontSize: 15,
    color: theme.colors.textSecondary
  },
  quickActions: {
    flexDirection: "row",
    gap: theme.spacing(2),
    marginTop: theme.spacing(3)
  },
  quickBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(1),
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    borderRadius: 999
  },
  quickBtnText: {
    color: theme.colors.primaryDark,
    fontWeight: "700",
    fontSize: 13
  },
  nextFollowUpRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(2),
    marginTop: theme.spacing(3),
    paddingTop: theme.spacing(3),
    borderTopWidth: 1,
    borderTopColor: theme.colors.border
  },
  nextFollowUpLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary
  },
  nextFollowUpValue: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.text,
    textAlign: "right"
  },
  section: {
    marginTop: theme.spacing(1)
  },
  blockTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text
  },
  blockHint: {
    marginTop: 4,
    marginBottom: theme.spacing(3),
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.textSecondary
  },
  activityHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(1)
  },
  activityHeaderText: {
    flex: 1
  },
  readonlyFields: {
    gap: theme.spacing(3)
  },
  readonlyField: {
    marginBottom: theme.spacing(0.5)
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(1),
    textTransform: "uppercase",
    letterSpacing: 0.3
  },
  infoText: {
    fontSize: 14,
    color: theme.colors.text,
    lineHeight: 20
  },
  readonlyValue: {
    paddingVertical: theme.spacing(2.5),
    paddingHorizontal: theme.spacing(3),
    borderRadius: 10,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: "hidden"
  },
  emptyFollowUps: {
    textAlign: "center",
    color: theme.colors.textSecondary,
    paddingVertical: theme.spacing(3),
    marginBottom: theme.spacing(2)
  },
  proposalsSection: {
    marginTop: theme.spacing(1),
    marginBottom: theme.spacing(2)
  }
});
