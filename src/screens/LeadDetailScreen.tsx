import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View
} from "react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { AppCard } from "@components/ui/AppCard";
import { AppButton } from "@components/ui/AppButton";
import { AppTextInput } from "@components/ui/AppTextInput";
import { KeyboardAwareScrollView } from "@components/ui/KeyboardAwareScrollView";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { SegmentedTabs } from "@components/ui/SegmentedTabs";
import { LeadStagePicker } from "@components/sales/LeadStagePicker";
import { LeadTypePicker } from "@components/sales/LeadTypePicker";
import { LeadTypeBadge } from "@components/sales/LeadTypeBadge";
import { FollowUpListItem } from "@components/sales/FollowUpListItem";
import { FollowUpForm, type FollowUpFormSubmit } from "@components/sales/FollowUpForm";
import { StageBadge } from "@components/sales/StageBadge";
import {
  completeFollowUp,
  convertLead,
  createFollowUp,
  getLeadsKanban,
  listFollowUps,
  patchLead,
  patchLeadStage
} from "@api/salesApi";
import { formatLeadDateTime } from "@config/salesSpanco";
import { formatAssigneesDisplay } from "@utils/mapSales";
import { getStageColor } from "@theme/stageColors";
import { usePermissions } from "@hooks/usePermissions";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import type { RootStackParamList } from "@navigation/routes";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { SalesFollowUp, LeadType, SpancoStage } from "@types/domain";
import { theme } from "@theme/theme";

type LeadDetailRoute = RouteProp<RootStackParamList, "LeadDetail">;

function isCompleted(followUp: SalesFollowUp): boolean {
  return followUp.completedAt != null && followUp.completedAt !== "";
}

export const LeadDetailScreen: React.FC = () => {
  const route = useRoute<LeadDetailRoute>();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { leadId } = route.params;
  const queryClient = useQueryClient();
  const { canManageLeads, canCreateFollowUp, canCompleteFollowUp } = usePermissions();
  const { insets } = useLayoutInsets();
  const [activeTab, setActiveTab] = useState("overview");
  const [notesDraft, setNotesDraft] = useState("");

  const { data: kanban, isLoading } = useQuery({
    queryKey: ["sales-leads"],
    queryFn: () => getLeadsKanban()
  });

  const lead = useMemo(
    () => kanban?.allLeads.find(item => item.id === leadId) ?? null,
    [kanban?.allLeads, leadId]
  );

  useEffect(() => {
    if (lead) {
      setNotesDraft(lead.notes ?? "");
    }
  }, [lead]);

  const { data: followUps = [], refetch: refetchFollowUps } = useQuery({
    queryKey: ["sales-follow-ups", leadId],
    queryFn: () => listFollowUps(leadId),
    enabled: leadId != null && leadId !== ""
  });

  const upcomingFollowUps = useMemo(
    () => followUps.filter(f => !isCompleted(f)),
    [followUps]
  );
  const completedFollowUps = useMemo(
    () => followUps.filter(f => isCompleted(f)),
    [followUps]
  );

  const invalidate = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["sales-leads"] });
    void queryClient.invalidateQueries({ queryKey: ["sales-follow-ups", leadId] });
  }, [queryClient, leadId]);

  const stageMutation = useMutation({
    mutationFn: (stage: SpancoStage) => patchLeadStage(leadId, stage),
    onSuccess: invalidate
  });

  const notesMutation = useMutation({
    mutationFn: (notes: string) => patchLead(leadId, { notes }),
    onSuccess: invalidate
  });

  const leadTypeMutation = useMutation({
    mutationFn: (nextType: LeadType) => patchLead(leadId, { leadType: nextType }),
    onSuccess: invalidate
  });

  const createFollowUpMutation = useMutation({
    mutationFn: async (payload: FollowUpFormSubmit) => {
      const created = await createFollowUp({
        leadId,
        type: payload.type,
        notes: payload.notes,
        dueAt: payload.dueAt
      });
      if (payload.completeImmediately) {
        return completeFollowUp(created.id, { outcome: "completed", notes: payload.notes });
      }
      return created;
    },
    onSuccess: () => {
      invalidate();
      void refetchFollowUps();
    }
  });

  const completeMutation = useMutation({
    mutationFn: (followUpId: string) => completeFollowUp(followUpId, { outcome: "completed" }),
    onSuccess: () => {
      invalidate();
      void refetchFollowUps();
    }
  });

  const convertMutation = useMutation({
    mutationFn: () => convertLead(leadId),
    onSuccess: result => {
      invalidate();
      Alert.alert("Converted", "Lead converted to client.", [
        {
          text: "View client",
          onPress: () => navigation.navigate("ClientDetail", { clientId: result.clientId })
        },
        { text: "OK" }
      ]);
    },
    onError: () => Alert.alert("Convert failed", "Could not convert lead to client.")
  });

  const handleStageChange = useCallback(
    (stage: SpancoStage) => {
      if (!canManageLeads) return;
      stageMutation.mutate(stage);
    },
    [canManageLeads, stageMutation]
  );

  const handleLeadTypeChange = useCallback(
    (nextType: LeadType) => {
      if (!canManageLeads) return;
      leadTypeMutation.mutate(nextType);
    },
    [canManageLeads, leadTypeMutation]
  );

  const handleSaveNotes = useCallback(() => {
    if (!canManageLeads) return;
    notesMutation.mutate(notesDraft);
  }, [canManageLeads, notesDraft, notesMutation]);

  const handleFollowUpSubmit = useCallback(
    async (payload: FollowUpFormSubmit) => {
      if (!canCreateFollowUp) return;
      await createFollowUpMutation.mutateAsync(payload);
    },
    [canCreateFollowUp, createFollowUpMutation]
  );

  if (isLoading || lead == null) {
    return (
      <ScreenLayout variant="content">
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  const stageColors = getStageColor(lead.stage);

  return (
    <ScreenLayout variant="content">
      <KeyboardAwareScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      >
      <AppCard style={[styles.heroCard, { borderLeftColor: stageColors.accent }]}>
        <View style={styles.heroTop}>
          <View style={styles.heroText}>
            <View style={styles.heroBadges}>
              <LeadTypeBadge type={lead.leadType} />
            </View>
            <Text style={styles.company}>{lead.companyName}</Text>
            <Text style={styles.subtitle}>{lead.contactName || "No contact name"}</Text>
          </View>
          <StageBadge stage={lead.stage} />
        </View>

        <View style={styles.quickActions}>
          {lead.phone ? (
            <Pressable
              style={styles.quickBtn}
              onPress={() => void Linking.openURL(`tel:${lead.phone}`)}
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

        <View style={styles.metaGrid}>
          {lead.phone ? <MetaRow icon="phone-portrait-outline" label="Phone" value={lead.phone} /> : null}
          {lead.email ? <MetaRow icon="at-outline" label="Email" value={lead.email} /> : null}
          {lead.location ? <MetaRow icon="location-outline" label="Location" value={lead.location} /> : null}
          <MetaRow icon="person-outline" label="Owner" value={lead.owner?.name ?? "—"} />
          <MetaRow icon="ribbon-outline" label="Assignees" value={formatAssigneesDisplay(lead)} />
          {lead.followUpAt ? (
            <MetaRow
              icon="calendar-outline"
              label="Next follow-up"
              value={formatLeadDateTime(lead.followUpAt)}
            />
          ) : null}
          {lead.linkedClient ? (
            <MetaRow
              icon="business-outline"
              label="Ledger"
              value={lead.linkedClient.companyName}
            />
          ) : null}
        </View>
        {canManageLeads && lead.status !== "converted" ? (
          <AppButton
            label={convertMutation.isPending ? "Converting..." : "Convert to client"}
            onPress={() =>
              Alert.alert("Convert lead", "Create a client from this lead?", [
                { text: "Cancel", style: "cancel" },
                { text: "Convert", onPress: () => convertMutation.mutate() }
              ])
            }
            loading={convertMutation.isPending}
          />
        ) : null}
      </AppCard>

      <SegmentedTabs
        activeId={activeTab}
        onChange={setActiveTab}
        options={[
          { id: "overview", label: "Overview" },
          { id: "followups", label: "Follow-ups", badge: followUps.length }
        ]}
      />

      {activeTab === "overview" ? (
        <View style={styles.section}>
          <AppCard>
            {canManageLeads ? (
              <LeadTypePicker
                value={lead.leadType ?? "call"}
                onSelect={handleLeadTypeChange}
                disabled={leadTypeMutation.isPending}
              />
            ) : (
              <View style={styles.readonlyTypeRow}>
                <Text style={styles.infoLabel}>Lead type</Text>
                <LeadTypeBadge type={lead.leadType} />
              </View>
            )}
            <LeadStagePicker
              value={lead.stage}
              onSelect={handleStageChange}
              disabled={!canManageLeads || stageMutation.isPending}
            />
            {lead.productPitch ? (
              <View style={styles.infoBlock}>
                <Text style={styles.infoLabel}>Product pitch</Text>
                <Text style={styles.infoText}>{lead.productPitch}</Text>
              </View>
            ) : null}
            {lead.callingFeedback ? (
              <View style={styles.infoBlock}>
                <Text style={styles.infoLabel}>Calling feedback</Text>
                <Text style={styles.infoText}>{lead.callingFeedback}</Text>
              </View>
            ) : null}
            {canManageLeads ? (
              <>
                <AppTextInput
                  label="Notes"
                  value={notesDraft}
                  onChangeText={setNotesDraft}
                  multiline
                />
                <AppButton
                  label={notesMutation.isPending ? "Saving..." : "Save notes"}
                  onPress={handleSaveNotes}
                  loading={notesMutation.isPending}
                />
              </>
            ) : (
              <Text style={styles.notesReadonly}>{lead.notes || "No notes"}</Text>
            )}
          </AppCard>
        </View>
      ) : (
        <View style={styles.section}>
          {canCreateFollowUp ? (
            <FollowUpForm
              onSubmit={handleFollowUpSubmit}
              isSubmitting={createFollowUpMutation.isPending}
            />
          ) : null}

          <Text style={styles.sectionHeading}>
            Upcoming ({upcomingFollowUps.length})
          </Text>
          {upcomingFollowUps.length === 0 ? (
            <Text style={styles.emptyFollowUps}>No scheduled follow-ups.</Text>
          ) : (
            upcomingFollowUps.map(item => (
              <FollowUpListItem
                key={item.id}
                followUp={item}
                canComplete={canCompleteFollowUp}
                onComplete={() => {
                  Alert.alert("Complete follow-up", "Mark this follow-up as done?", [
                    { text: "Cancel", style: "cancel" },
                    { text: "Done", onPress: () => completeMutation.mutate(item.id) }
                  ]);
                }}
              />
            ))
          )}

          <Text style={[styles.sectionHeading, styles.sectionHeadingSpaced]}>
            History ({completedFollowUps.length})
          </Text>
          {completedFollowUps.length === 0 ? (
            <Text style={styles.emptyFollowUps}>No completed follow-ups yet.</Text>
          ) : (
            completedFollowUps.map(item => (
              <FollowUpListItem key={item.id} followUp={item} />
            ))
          )}
        </View>
      )}
    </KeyboardAwareScrollView>
    </ScreenLayout>
  );
};

function MetaRow({
  icon,
  label,
  value
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.metaRow}>
      <Ionicons name={icon} size={16} color={theme.colors.textSecondary} />
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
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
  heroCard: {
    borderLeftWidth: 4,
    marginBottom: theme.spacing(3)
  },
  heroTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: theme.spacing(2)
  },
  heroText: {
    flex: 1
  },
  heroBadges: {
    flexDirection: "row",
    marginBottom: theme.spacing(1)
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
  metaGrid: {
    marginTop: theme.spacing(3),
    gap: theme.spacing(2)
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(2)
  },
  metaLabel: {
    width: 88,
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary
  },
  metaValue: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.text
  },
  section: {
    marginTop: theme.spacing(3)
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(2)
  },
  sectionHeadingSpaced: {
    marginTop: theme.spacing(4)
  },
  infoBlock: {
    marginBottom: theme.spacing(3)
  },
  readonlyTypeRow: {
    marginBottom: theme.spacing(3)
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(1)
  },
  infoText: {
    fontSize: 14,
    color: theme.colors.text,
    lineHeight: 20
  },
  notesReadonly: {
    fontSize: 14,
    color: theme.colors.text,
    lineHeight: 20
  },
  emptyFollowUps: {
    textAlign: "center",
    color: theme.colors.textSecondary,
    paddingVertical: theme.spacing(3),
    marginBottom: theme.spacing(2)
  }
});
