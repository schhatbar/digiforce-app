import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRoute, RouteProp } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getClient,
  listClientFeedback,
  updateClient,
  updateFeedbackAction,
  type ClientFeedbackEntry
} from "@api/clientsApi";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { AppTextInput } from "@components/ui/AppTextInput";
import { KeyboardAwareScrollView } from "@components/ui/KeyboardAwareScrollView";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ClientCredentialsSection } from "@components/clients/ClientCredentialsSection";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import { displayText } from "@utils/displayValue";
import { theme } from "@theme/theme";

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
  const queryClient = useQueryClient();
  const {
    canUpdateClients,
    canUpdateClientFeedback,
    canViewClientCredentials,
    canManageClientCredentials,
    canRevealClientCredentials
  } = usePermissions();

  const [companyName, setCompanyName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["client", clientId],
    queryFn: () => getClient(clientId)
  });

  const { data: feedbackData, isLoading: feedbackLoading } = useQuery({
    queryKey: ["client-feedback", clientId],
    queryFn: () => listClientFeedback(clientId)
  });

  useEffect(() => {
    if (data) {
      setCompanyName(data.companyName ?? "");
      setContactPerson(data.contactPerson ?? "");
      setPhone(data.phone ?? "");
      setEmail(data.email ?? "");
      setStatus(data.status ?? "");
    }
  }, [data]);

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["client", clientId] });
    void queryClient.invalidateQueries({ queryKey: ["client-feedback", clientId] });
    void queryClient.invalidateQueries({ queryKey: ["clients"] });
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

  if (isLoading) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  const feedback = feedbackData?.feedback ?? [];

  return (
    <ScreenLayout variant="content">
      <KeyboardAwareScrollView
        contentContainerStyle={styles.content}
      >
        <ScreenHeader
          title={data?.companyName ?? "Client"}
          subtitle={data?.contactPerson}
        />

        <AppCard>
          {canUpdateClients ? (
            <>
              <AppTextInput
                label="Company name"
                value={companyName}
                onChangeText={setCompanyName}
              />
              <AppTextInput
                label="Contact person"
                value={contactPerson}
                onChangeText={setContactPerson}
              />
              <AppTextInput label="Phone" value={phone} onChangeText={setPhone} />
              <AppTextInput label="Email" value={email} onChangeText={setEmail} />
              <AppTextInput label="Status" value={status} onChangeText={setStatus} />
              <AppButton
                label="Save"
                onPress={() => saveMutation.mutate(undefined)}
                loading={saveMutation.isPending}
                disabled={!companyName.trim()}
              />
            </>
          ) : (
            <>
              <DetailField label="Email" value={data?.email} />
              <DetailField label="Phone" value={data?.phone} />
              <DetailField label="Status" value={data?.status} />
              <DetailField label="Service" value={data?.serviceType} />
              <DetailField
                label="Feedback count"
                value={data?.feedbackCount != null ? String(data.feedbackCount) : undefined}
              />
            </>
          )}
        </AppCard>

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
      </KeyboardAwareScrollView>
    </ScreenLayout>
  );
};

function DetailField({ label, value }: { label: string; value?: string | null | unknown }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{displayText(value)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing(3)
  },
  field: {
    marginBottom: theme.spacing(3)
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    textTransform: "uppercase",
    marginBottom: theme.spacing(0.5)
  },
  fieldValue: {
    fontSize: 16,
    color: theme.colors.text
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
