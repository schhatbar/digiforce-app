import React, { useCallback, useMemo, useRef, useState } from "react";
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
import { LeadFollowUpsPanel } from "@components/sales/LeadFollowUpsPanel";
import type { FollowUpFormSubmit } from "@components/sales/FollowUpForm";
import { LeadClientDetailsReadout } from "@components/sales/LeadClientDetailsReadout";
import { LeadProposalsPanel } from "@components/sales/LeadProposalsPanel";
import { CustomerSalesPanel } from "@components/sales/CustomerSalesPanel";
import { StageBadge } from "@components/sales/StageBadge";
import {
  convertLead,
  createFollowUp,
  uploadFollowUpAttachment,
  getBookingStatus,
  getLeadHistory,
  getSalesLeadById,
  patchLead,
  patchLeadStage
} from "@api/salesApi";
import { EntityHistoryTimeline } from "@components/history/EntityHistoryTimeline";
import { BookingBlockedBanner } from "@components/sales/BookingBlockedBanner";
import { getAllowedTargetStages, canTransitionLeadStage } from "@utils/salesPipelineStage";
import { formatLeadDateTime } from "@config/salesSpanco";
import { DEFAULT_LEAD_TYPE } from "@config/salesLeadTypes";
import { getBucketColors, getFollowUpDisplayState } from "@utils/leadScheduleBucket";
import { isCalendarDateBeforeToday } from "@utils/calendarDay";
import {
  buildBookingBlockMessageFromItems,
  isClearingOverdueLead,
  normalizeBookingStatus
} from "@utils/bookingStatusUtils";
import { followUpSubmitToCreateBody } from "@utils/followUpCreateBody";
import { openPhoneContactActions } from "@utils/phoneContactActions";
import { getStageColor } from "@theme/stageColors";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { useAppToast } from "@hooks/useAppToast";
import { usePermissions } from "@hooks/usePermissions";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import type { RootStackParamList } from "@navigation/routes";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { LeadType, SpancoStage } from "@types/domain";
import { theme } from "@theme/theme";
import { CustomFieldsCard } from "@components/customFields/CustomFieldsCard";

type LeadDetailRoute = RouteProp<RootStackParamList, "LeadDetail">;
type LeadDetailTab = "followUps" | "details" | "history";

function useLeadById(leadId: string) {
  const { data: lead = null, isLoading } = useQuery({
    queryKey: ["sales-lead", leadId],
    queryFn: () => getSalesLeadById(leadId),
    enabled: Boolean(leadId)
  });

  return { lead, isLoading };
}

export const LeadDetailScreen: React.FC = () => {
  const route = useRoute<LeadDetailRoute>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { leadId } = route.params;
  const queryClient = useQueryClient();
  const { canManageLeads, canCreateFollowUp, canManageFollowUps } = usePermissions();
  const [activeTab, setActiveTab] = useState<LeadDetailTab>("followUps");
  const scrollRef = useRef<ScrollView>(null);

  const { lead, isLoading } = useLeadById(leadId);

  const { data: historyFeed, isLoading: historyLoading } = useQuery({
    queryKey: ["lead-history", leadId],
    queryFn: () => getLeadHistory(leadId, { limit: 100 }),
    enabled: leadId != null && leadId !== ""
  });

  const { data: bookingStatus } = useQuery({
    queryKey: ["sales-leads-booking-status"],
    queryFn: getBookingStatus,
    enabled: canManageLeads
  });

  const otherOverdueItems = useMemo(() => {
    if (!bookingStatus) return [];
    return normalizeBookingStatus(bookingStatus, new Map(), {
      excludeLeadId: leadId
    }).actionableItems;
  }, [bookingStatus, leadId]);

  const leadIsOverdue = useMemo(
    () => Boolean(lead?.followUpAt && isCalendarDateBeforeToday(lead.followUpAt)),
    [lead?.followUpAt]
  );

  const historyItems = historyFeed?.items ?? [];

  const invalidate = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["sales-leads"] });
    void queryClient.invalidateQueries({ queryKey: ["sales-lead", leadId] });
    void queryClient.invalidateQueries({ queryKey: ["lead-history", leadId] });
    void queryClient.invalidateQueries({ queryKey: ["sales", "proposals", leadId] });
    void queryClient.invalidateQueries({ queryKey: ["sales-leads-booking-status"] });
    void queryClient.invalidateQueries({ queryKey: ["sales-follow-ups", leadId] });
  }, [queryClient, leadId]);

  const toast = useAppToast();
  const resolvedLeadType = lead?.leadType ?? DEFAULT_LEAD_TYPE;

  const stageMutation = useMutationFeedback({
    mutationFn: (stage: SpancoStage) => patchLeadStage(leadId, stage),
    successMessage: "Stage updated",
    errorMessage: "Could not update stage",
    onSuccess: invalidate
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

  const logFollowUpMutation = useMutationFeedback({
    mutationFn: async (payload: FollowUpFormSubmit) => {
      // createFollowUp updates lead.followUpAt and skips the booking guard when clearing
      // this overdue lead (today+). Matches web Schedule follow-up → Add to Activity.
      const created = await createFollowUp(followUpSubmitToCreateBody(payload, { leadId }));
      if (payload.file && created?.id) {
        await uploadFollowUpAttachment(created.id, payload.file);
      }
    },
    successMessage: "Follow-up saved",
    errorMessage: "Could not save follow-up",
    onSuccess: invalidate
  });

  const handleSubmitFollowUp = useCallback(
    async (payload: FollowUpFormSubmit) => {
      if (!canCreateFollowUp) {
        toast.error("You do not have permission to log follow-ups");
        throw new Error("Missing follow-up permission");
      }
      // Logging an activity is today. There is no follow-up due date on the log.
      if (
        !leadIsOverdue &&
        otherOverdueItems.length > 0 &&
        !isClearingOverdueLead(lead, new Date())
      ) {
        toast.error(buildBookingBlockMessageFromItems(otherOverdueItems));
        throw new Error("Booking blocked by other overdue leads");
      }
      await logFollowUpMutation.mutateAsync(payload);
      // Activity updates land on History (web parity). Start meeting stays on Follow-ups via Book flow.
      setActiveTab("history");
    },
    [
      canCreateFollowUp,
      lead,
      leadIsOverdue,
      logFollowUpMutation,
      otherOverdueItems.length,
      toast
    ]
  );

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
            <Pressable
              style={styles.quickBtn}
              onPress={() => setActiveTab("details")}
              accessibilityRole="button"
              accessibilityLabel="Open client details"
            >
              <Ionicons name="information-circle-outline" size={18} color={theme.colors.primary} />
              <Text style={styles.quickBtnText}>Details</Text>
            </Pressable>
          </View>

          {lead.followUpAt ? (
            <Pressable
              style={styles.nextFollowUpRow}
              onPress={() => setActiveTab("followUps")}
              accessibilityRole="button"
              accessibilityLabel="Open follow-ups tab"
            >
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
              <Ionicons name="chevron-forward" size={16} color={theme.colors.textSecondary} />
            </Pressable>
          ) : (
            <Pressable
              style={styles.nextFollowUpRow}
              onPress={() => setActiveTab("followUps")}
              accessibilityRole="button"
              accessibilityLabel="Schedule follow-up"
            >
              <Ionicons name="calendar-outline" size={16} color={theme.colors.warning} />
              <Text style={styles.nextFollowUpLabel}>Follow-up not set</Text>
              <Text style={[styles.nextFollowUpValue, { color: theme.colors.primary }]}>
                Schedule
              </Text>
              <Ionicons name="chevron-forward" size={16} color={theme.colors.primary} />
            </Pressable>
          )}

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

        <CustomFieldsCard entity="lead" values={lead.customFields} style={styles.pipelineCard} />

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
            onChange={id => setActiveTab(id as LeadDetailTab)}
            options={[
              { id: "followUps", label: "Follow-ups" },
              { id: "details", label: "Details" },
              {
                id: "history",
                label: "History",
                badge: historyItems.length || undefined
              }
            ]}
          />
        </View>

        {activeTab === "followUps" ? (
          <>
            {canManageLeads && otherOverdueItems.length > 0 ? (
              <View style={styles.bookingBannerWrap}>
                <BookingBlockedBanner
                  items={otherOverdueItems}
                  variant="clearHint"
                  onOpenLead={id => navigation.push("LeadDetail", { leadId: id })}
                  onOpenClient={id => navigation.navigate("ClientDetail", { clientId: id })}
                />
              </View>
            ) : null}
            <LeadFollowUpsPanel
              leadId={leadId}
              companyName={lead.companyName}
              canManage={canCreateFollowUp && lead.status === "open"}
              canStartCompleteMeeting={canManageFollowUps}
              isSubmitting={logFollowUpMutation.isPending}
              clearingOverdue={leadIsOverdue}
              onSubmitFollowUp={handleSubmitFollowUp}
              onMeetingUpdateSaved={() => setActiveTab("history")}
              onOpenVisit={id => navigation.navigate("SalesVisitDetail", { visitId: id })}
            />
          </>
        ) : null}

        {activeTab === "details" ? (
          <AppCard style={styles.tabCard}>
            <View style={styles.activityHeader}>
              <View style={styles.activityHeaderText}>
                <Text style={styles.blockTitle}>Client details</Text>
                <Text style={styles.blockHint}>
                  Labels only — same as web. Schedule follow-ups on the Follow-ups tab; they appear under
                  History.
                </Text>
              </View>
              <LeadTypeBadge type={resolvedLeadType} compact />
            </View>
            <LeadClientDetailsReadout lead={lead} />
          </AppCard>
        ) : null}

        {activeTab === "history" ? (
          <AppCard style={styles.tabCard}>
            <Text style={styles.blockTitle}>History</Text>
            <Text style={styles.blockHint}>
              Field edits, stage changes, proposals, and follow-ups.
            </Text>
            <EntityHistoryTimeline
              items={historyItems}
              isLoading={historyLoading}
              emptyMessage="No activity yet. New edits and follow-ups will appear here."
            />
          </AppCard>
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

        <View style={styles.proposalsSection}>
          <CustomerSalesPanel leadId={leadId} customerName={lead.companyName || lead.contactName} />
        </View>
      </KeyboardAwareScrollView>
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
    paddingBottom: theme.spacing(8)
  },
  bookingBannerWrap: {
    marginHorizontal: -theme.spacing(3),
    marginBottom: theme.spacing(2)
  },
  detailsCard: {
    borderLeftWidth: 4,
    marginBottom: theme.spacing(2),
    paddingVertical: theme.spacing(4),
    paddingHorizontal: theme.spacing(4)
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
    flexWrap: "wrap",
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
  infoLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(1),
    textTransform: "uppercase",
    letterSpacing: 0.3
  },
  proposalsSection: {
    marginTop: theme.spacing(1),
    marginBottom: theme.spacing(2)
  }
});
