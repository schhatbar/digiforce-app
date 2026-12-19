import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getClient,
  listClientFeedback,
  updateClient,
  updateFeedbackAction,
  type ClientFeedbackEntry
} from "@api/clientsApi";
import { createFollowUp, getClientHistory, uploadFollowUpAttachment } from "@api/salesApi";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { AppTextInput } from "@components/ui/AppTextInput";
import { FormSelectField } from "@components/ui/FormSelectField";
import { KeyboardAwareScrollView } from "@components/ui/KeyboardAwareScrollView";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { SegmentedTabs } from "@components/ui/SegmentedTabs";
import { ClientCredentialsSection } from "@components/clients/ClientCredentialsSection";
import { ClientMeetingsPanel } from "@components/clients/ClientMeetingsPanel";
import { ClientPaymentLinksPanel } from "@components/clients/ClientPaymentLinksPanel";
import { CustomerSalesPanel } from "@components/sales/CustomerSalesPanel";
import type { FollowUpFormSubmit } from "@components/sales/FollowUpForm";
import { EntityHistoryTimeline } from "@components/history/EntityHistoryTimeline";
import { ActivityHistoryFilters } from "@components/history/ActivityHistoryFilters";
import { HISTORY_FOLLOW_UP_TYPE_FILTERS } from "@config/salesSpanco";
import { CLIENT_STATUS_OPTIONS, isClientStatus } from "@constants/clientStatus";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import { LabelValueRow } from "@components/ui/LabelValueRow";
import { followUpSubmitToCreateBody } from "@utils/followUpCreateBody";
import { openPhoneContactActions } from "@utils/phoneContactActions";
import { theme } from "@theme/theme";
import { useAppToast } from "@hooks/useAppToast";
import { CustomFieldsCard } from "@components/customFields/CustomFieldsCard";

type ClientDetailTab = "details" | "meetings" | "orders" | "payments" | "history";

const CLIENT_HISTORY_FILTERS = [
  { id: "all", label: "All" },
  { id: "field_change", label: "Fields" },
  ...HISTORY_FOLLOW_UP_TYPE_FILTERS,
  { id: "follow_up", label: "Follow-ups" },
  { id: "proposal", label: "Proposals" },
  { id: "entitlement", label: "Package" },
  { id: "task", label: "Tasks" },
  { id: "from_lead", label: "From lead" }
];

function actionStatusColor(status?: string): string {
  switch (status) {
    case "Done":
      return "#059669";
    case "In Progress":
      return "#F59E0B";
    case "Blocked":
      return "#DC2626";
    default:
      return theme.colors.textSecondary;
  }
}

function FeedbackRow({
  entry,
  clientId,
  canUpdate,
  onMarkedDone
}: {
  entry: ClientFeedbackEntry;
  clientId: string;
  canUpdate: boolean;
  onMarkedDone: () => void;
}) {
  const markDoneMutation = useMutationFeedback({
    mutationFn: () =>
      updateFeedbackAction(clientId, entry.id, {
        actionRequired: { status: "Done" }
      }),
    successMessage: "Action marked done",
    errorMessage: "Could not update feedback action",
    onSuccess: onMarkedDone
  });

  const showAction = entry.isActionRequired || entry.actionRequired != null;
  const actionStatus = entry.actionRequired?.status ?? "Pending";

  return (
    <AppCard style={styles.feedbackCard}>
      {entry.feedbackDate ? (
        <Text style={styles.feedbackDate}>{entry.feedbackDate}</Text>
      ) : null}
      <Text style={styles.feedbackText}>{entry.feedbackText ?? "—"}</Text>
      {entry.actionNote ? (
        <Text style={styles.actionNote}>Action: {entry.actionNote}</Text>
      ) : null}
      {showAction ? (
        <View style={styles.actionRow}>
          <View
            style={[
              styles.statusChip,
              { backgroundColor: actionStatusColor(actionStatus) }
            ]}
          >
            <Text style={styles.statusChipText}>{actionStatus}</Text>
          </View>
          {canUpdate && actionStatus !== "Done" ? (
            <AppButton
              label="Mark done"
              variant="outline"
              onPress={() => markDoneMutation.mutate(undefined)}
              loading={markDoneMutation.isPending}
            />
          ) : null}
        </View>
      ) : null}
    </AppCard>
  );
}

export const ClientDetailScreen: React.FC = () => {
  const { clientId } = useRoute<RouteProp<RootStackParamList, "ClientDetail">>().params;
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const {
    canUpdateClients,
    canUpdateClientFeedback,
    canViewClientCredentials,
    canManageClientCredentials,
    canRevealClientCredentials,
    canManageClientPaymentLinks,
    canCreateFollowUp,
    canManageFollowUps,
    canViewQuotations,
    canViewSalesOrders
  } = usePermissions();

  const [activeTab, setActiveTab] = useState<ClientDetailTab>("details");
  const [historyKind, setHistoryKind] = useState("all");
  const [companyName, setCompanyName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("Active");
  const [fieldErrors, setFieldErrors] = useState<{ status?: string; companyName?: string }>({});
  const toast = useAppToast();

  const { data, isLoading } = useQuery({
    queryKey: ["client", clientId],
    queryFn: () => getClient(clientId)
  });

  const { data: feedbackData, isLoading: feedbackLoading } = useQuery({
    queryKey: ["client-feedback", clientId],
    queryFn: () => listClientFeedback(clientId)
  });

  const { data: historyData, isLoading: historyLoading } = useQuery({
    queryKey: ["client-history", clientId, historyKind],
    queryFn: () =>
      getClientHistory(clientId, {
        limit: 100,
        kind: historyKind && historyKind !== "all" ? historyKind : undefined
      })
  });

  useEffect(() => {
    if (data) {
      setCompanyName(data.companyName ?? "");
      setContactPerson(data.contactPerson ?? "");
      setPhone(data.phone ?? "");
      setEmail(data.email ?? "");
      setStatus(isClientStatus(data.status) ? data.status : "Active");
      setFieldErrors({});
    }
  }, [data]);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["client", clientId] });
    void queryClient.invalidateQueries({ queryKey: ["client-feedback", clientId] });
    void queryClient.invalidateQueries({ queryKey: ["clients"] });
    void queryClient.invalidateQueries({ queryKey: ["client-history", clientId] });
    void queryClient.invalidateQueries({ queryKey: ["sales-follow-ups", "client", clientId] });
  };

  const saveMutation = useMutationFeedback({
    mutationFn: () =>
      updateClient(clientId, {
        companyName: companyName.trim(),
        contactPerson: contactPerson.trim() || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        status: status.trim() || undefined
      }),
    successMessage: "Client saved",
    errorMessage: "Could not save client",
    onSuccess: invalidate
  });

  const validateAndSave = () => {
    const next: { status?: string; companyName?: string } = {};
    if (!companyName.trim()) next.companyName = "Company name is required.";
    if (!isClientStatus(status)) next.status = "Select a valid status.";
    setFieldErrors(next);
    const first = Object.values(next)[0];
    if (first) {
      toast.error(first);
      return;
    }
    saveMutation.mutate(undefined);
  };

  const logMeetingMutation = useMutationFeedback({
    mutationFn: async (payload: FollowUpFormSubmit) => {
      const created = await createFollowUp(followUpSubmitToCreateBody(payload, { clientId }));
      if (payload.file && created?.id) {
        await uploadFollowUpAttachment(created.id, payload.file);
      }
    },
    successMessage: "Meeting saved",
    errorMessage: "Could not save meeting",
    onSuccess: invalidate
  });

  if (isLoading) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  const feedback = feedbackData?.feedback ?? [];
  const historyItems = historyData?.items ?? [];

  return (
    <ScreenLayout variant="content">
      <KeyboardAwareScrollView
        contentContainerStyle={styles.content}
      >
        <ScreenHeader
          title={data?.companyName ?? "Client"}
          subtitle={data?.contactPerson}
        />

        <View style={styles.tabsWrap}>
          <SegmentedTabs
            activeId={activeTab}
            onChange={id => setActiveTab(id as ClientDetailTab)}
            options={[
              { id: "details", label: "Details" },
              { id: "meetings", label: "Meetings" },
              ...(canViewQuotations || canViewSalesOrders ? [{ id: "orders", label: "Orders" }] : []),
              ...(canManageClientPaymentLinks ? [{ id: "payments", label: "Payments" }] : []),
              {
                id: "history",
                label: "Activity",
                badge: historyItems.length || undefined
              }
            ]}
          />
        </View>

        {activeTab === "details" ? (
          <>
            <AppCard>
          {canUpdateClients ? (
            <>
              <AppTextInput
                label="Company name"
                value={companyName}
                onChangeText={text => {
                  setCompanyName(text);
                  setFieldErrors(prev => ({ ...prev, companyName: undefined }));
                }}
                error={fieldErrors.companyName}
              />
              <AppTextInput
                label="Contact person"
                value={contactPerson}
                onChangeText={setContactPerson}
              />
              <AppTextInput label="Phone" value={phone} onChangeText={setPhone} />
              <AppTextInput label="Email" value={email} onChangeText={setEmail} />
              <FormSelectField
                label="Status"
                required
                options={CLIENT_STATUS_OPTIONS}
                value={status}
                error={fieldErrors.status}
                onChange={next => {
                  setStatus(next);
                  setFieldErrors(prev => ({ ...prev, status: undefined }));
                }}
                description="Draft, Active, Inactive, or On Hold"
              />
              <AppButton
                label="Save"
                onPress={validateAndSave}
                loading={saveMutation.isPending}
                disabled={!companyName.trim()}
              />
            </>
          ) : (
            <>
              <LabelValueRow label="Company name" value={data?.companyName} />
              <LabelValueRow label="Contact person" value={data?.contactPerson} />
              <LabelValueRow
                label="Phone"
                value={data?.phone}
                onValuePress={
                  data?.phone ? () => openPhoneContactActions(String(data.phone)) : undefined
                }
              />
              <LabelValueRow label="Email" value={data?.email} />
              <LabelValueRow label="Status" value={data?.status} />
              <LabelValueRow label="Service" value={data?.serviceType} />
              <LabelValueRow
                label="Feedback count"
                value={data?.feedbackCount != null ? String(data.feedbackCount) : undefined}
                isLast
              />
            </>
          )}
        </AppCard>

        <CustomFieldsCard entity="client" values={data?.customFields} />

        <ClientCredentialsSection
          clientId={clientId}
          canView={canViewClientCredentials}
          canManage={canManageClientCredentials}
          canReveal={canRevealClientCredentials}
        />

        <Text style={styles.sectionTitle}>Feedback</Text>
        {feedbackLoading ? (
          <LoadingSpinner />
        ) : feedback.length === 0 ? (
          <Text style={styles.emptyText}>No feedback yet.</Text>
        ) : (
          feedback.map(entry => (
            <FeedbackRow
              key={entry.id}
              entry={entry}
              clientId={clientId}
              canUpdate={canUpdateClientFeedback}
              onMarkedDone={invalidate}
            />
          ))
        )}
          </>
        ) : null}

        {activeTab === "meetings" ? (
          <ClientMeetingsPanel
            clientId={clientId}
            companyName={data?.companyName}
            canManage={canCreateFollowUp}
            canStartCompleteMeeting={canManageFollowUps}
            isSubmitting={logMeetingMutation.isPending}
            onSubmitMeeting={async payload => {
              await logMeetingMutation.mutateAsync(payload);
              setActiveTab("history");
            }}
            onMeetingUpdateSaved={() => setActiveTab("history")}
            onOpenVisit={id => navigation.navigate("SalesVisitDetail", { visitId: id })}
          />
        ) : null}

        {activeTab === "orders" ? (
          <CustomerSalesPanel clientId={clientId} customerName={data?.companyName} />
        ) : null}

        {activeTab === "payments" && canManageClientPaymentLinks ? (
          <ClientPaymentLinksPanel
            clientId={clientId}
            clientEmail={data?.email}
            canManage={canManageClientPaymentLinks}
          />
        ) : null}

        {activeTab === "history" ? (
          <AppCard>
            <Text style={styles.sectionTitleActivity}>Activity</Text>
            <Text style={styles.emptyText}>
              Field edits, meeting updates, proposals, and package changes. Filter Call, Meeting,
              Online meeting, or General to scan those entries.
            </Text>
            <ActivityHistoryFilters
              filters={CLIENT_HISTORY_FILTERS}
              value={historyKind}
              onChange={setHistoryKind}
            />
            <EntityHistoryTimeline
              items={historyItems}
              isLoading={historyLoading}
              emptyMessage="No activity for this filter yet. New edits and meetings will appear here."
            />
          </AppCard>
        ) : null}
      </KeyboardAwareScrollView>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing(3)
  },
  tabsWrap: {
    marginBottom: theme.spacing(3)
  },
  sectionTitleActivity: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(1)
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text,
    marginTop: theme.spacing(4),
    marginBottom: theme.spacing(2)
  },
  emptyText: {
    color: theme.colors.textSecondary,
    fontSize: 14
  },
  feedbackCard: {
    marginBottom: theme.spacing(2)
  },
  feedbackDate: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(1)
  },
  feedbackText: {
    fontSize: 14,
    color: theme.colors.text,
    lineHeight: 20
  },
  actionNote: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing(1)
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing(2),
    marginTop: theme.spacing(2)
  },
  statusChip: {
    paddingHorizontal: theme.spacing(2),
    paddingVertical: theme.spacing(1),
    borderRadius: 999
  },
  statusChipText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600"
  }
});
