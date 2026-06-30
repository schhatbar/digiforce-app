import React from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  acceptProposal,
  canReopenProposal,
  formatProposalInr,
  getProposal,
  rejectProposal,
  reopenProposal
} from "@api/proposalsApi";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { KeyboardAwareScrollView } from "@components/ui/KeyboardAwareScrollView";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ProposalStatusBadge } from "@components/sales/ProposalStatusBadge";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import { displayText } from "@utils/displayValue";
import { isoDateFromApiDate } from "@utils/proposalValidity";
import { theme } from "@theme/theme";

export const ProposalDetailScreen: React.FC = () => {
  const { proposalId } = useRoute<RouteProp<RootStackParamList, "ProposalDetail">>().params;
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const {
    canUpdateProposal,
    canSendProposal,
    canAcceptProposal,
    canRejectProposal
  } = usePermissions();

  const { data, isLoading } = useQuery({
    queryKey: ["sales", "proposal", proposalId],
    queryFn: () => getProposal(proposalId)
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["sales", "proposal", proposalId] });
    void queryClient.invalidateQueries({ queryKey: ["sales-proposals"] });
    if (data?.leadId) {
      void queryClient.invalidateQueries({ queryKey: ["sales", "proposals", data.leadId] });
    }
    void queryClient.invalidateQueries({ queryKey: ["sales-leads"] });
  };

  const acceptMutation = useMutationFeedback({
    mutationFn: () => acceptProposal(proposalId),
    successMessage: "Proposal accepted",
    onSuccess: invalidate
  });

  const rejectMutation = useMutationFeedback({
    mutationFn: () => rejectProposal(proposalId),
    successMessage: "Proposal rejected",
    onSuccess: invalidate
  });

  const reopenMutation = useMutationFeedback({
    mutationFn: () => reopenProposal(proposalId),
    successMessage: "Proposal reopened as draft",
    onSuccess: () => {
      invalidate();
      navigation.navigate("CreateEditProposal", {
        proposalId,
        leadId: data?.leadId ?? undefined
      });
    }
  });

  if (isLoading || data == null) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  const company = data.clientSnapshot.company || "Proposal";
  const isDraft = data.status === "Draft";
  const needsReopen = canReopenProposal(data.status);
  const canEditDraft = canUpdateProposal && isDraft;
  const canEditViaReopen = canUpdateProposal && needsReopen;
  const canSendNow = canSendProposal && ["Draft", "Sent", "Viewed"].includes(data.status);
  const canAcceptNow = canAcceptProposal && ["Sent", "Viewed"].includes(data.status);
  const canRejectNow = canRejectProposal && ["Sent", "Viewed"].includes(data.status);
  const linkExpiry = isoDateFromApiDate(data.publicViewExpiresAt);
  const addonCount = data.addonLines?.length ?? 0;

  return (
    <ScreenLayout variant="content">
      <KeyboardAwareScrollView
        contentContainerStyle={styles.content}
      >
        <ScreenHeader
          title={`v${data.version} · ${company}`}
          subtitle={data.leadCompanyName || (data.leadId ? "Linked lead" : "Standalone")}
          icon="document-text-outline"
        />

        <AppCard>
          <View style={styles.statusRow}>
            <ProposalStatusBadge status={data.status} />
            <Text style={styles.total}>{formatProposalInr(data.total)}</Text>
          </View>
          <DetailField label="Subtotal" value={formatProposalInr(data.subtotal)} />
          <DetailField
            label="GST"
            value={data.includeGst ? `Included (${formatProposalInr(data.tax)})` : "Excluded"}
          />
          <DetailField label="Contact" value={data.clientSnapshot.contact || "—"} />
          <DetailField label="Email" value={data.clientSnapshot.email || "—"} />
          <DetailField label="Phone" value={data.clientSnapshot.phone || "—"} />
          {data.clientSnapshot.gst ? (
            <DetailField label="GSTIN" value={data.clientSnapshot.gst} />
          ) : null}
          {linkExpiry ? (
            <DetailField label="Link valid until" value={linkExpiry} />
          ) : null}
          {data.sentAt ? (
            <DetailField label="Sent at" value={formatDateTime(data.sentAt)} />
          ) : null}
          {data.notes ? <DetailField label="Notes" value={data.notes} /> : null}
        </AppCard>

        {(data.status === "Accepted" || data.clientAcceptedByName || data.clientAcceptedByEmail) && (
          <AppCard>
            <Text style={styles.sectionTitle}>Client acceptance</Text>
            {data.acceptedAt ? (
              <DetailField label="Accepted at" value={formatDateTime(data.acceptedAt)} />
            ) : null}
            {data.clientAcceptedByName ? (
              <DetailField label="Accepted by" value={data.clientAcceptedByName} />
            ) : null}
            {data.clientAcceptedByEmail ? (
              <DetailField label="Acceptance email" value={data.clientAcceptedByEmail} />
            ) : null}
            {data.clientAcceptanceNote ? (
              <DetailField label="Note" value={data.clientAcceptanceNote} />
            ) : null}
            {data.clientMeetingAt ? (
              <DetailField label="Meeting at" value={formatDateTime(data.clientMeetingAt)} />
            ) : null}
          </AppCard>
        )}

        {data.status === "Rejected" && data.rejectedAt ? (
          <AppCard>
            <Text style={styles.sectionTitle}>Rejection</Text>
            <DetailField label="Rejected at" value={formatDateTime(data.rejectedAt)} />
          </AppCard>
        ) : null}

        <AppCard>
          <Text style={styles.sectionTitle}>Packages ({data.packageLines.length})</Text>
          {data.packageLines.length === 0 ? (
            <Text style={styles.muted}>No package lines.</Text>
          ) : (
            data.packageLines.map((line, index) => (
              <View key={`${line.packageId || "custom"}-${index}`} style={styles.packageRow}>
                <Text style={styles.packageName}>{line.packageName}</Text>
                {line.tagline ? <Text style={styles.packageTagline}>{line.tagline}</Text> : null}
                {line.description ? (
                  <Text style={styles.packageDescription}>{line.description}</Text>
                ) : null}
                <Text style={styles.packageMeta}>
                  {line.services.length} service{line.services.length === 1 ? "" : "s"} ·{" "}
                  {formatProposalInr(line.packagePrice)}
                  {line.estimatedDeliveryDays != null
                    ? ` · ~${line.estimatedDeliveryDays} days`
                    : ""}
                </Text>
                {line.services.map((svc, svcIndex) => (
                  <View key={`${svc.serviceId || svc.serviceName}-${svcIndex}`} style={styles.serviceRow}>
                    <Text style={styles.serviceName}>
                      • {svc.serviceName}
                      {svc.quantity > 1 ? ` × ${svc.quantity}` : ""}
                    </Text>
                    {svc.description ? (
                      <Text style={styles.serviceDescription}>{svc.description}</Text>
                    ) : null}
                  </View>
                ))}
                {line.terms && line.terms.length > 0 ? (
                  <View style={styles.termsBlock}>
                    <Text style={styles.termsLabel}>Terms</Text>
                    {line.terms.map((term, termIndex) => (
                      <Text key={`term-${termIndex}`} style={styles.termItem}>
                        • {term}
                      </Text>
                    ))}
                  </View>
                ) : null}
              </View>
            ))
          )}
        </AppCard>

        {addonCount > 0 ? (
          <AppCard>
            <Text style={styles.sectionTitle}>Add-ons ({addonCount})</Text>
            {data.addonLines.map((addon, index) => (
              <View key={`${addon.addonId || addon.name}-${index}`} style={styles.packageRow}>
                <Text style={styles.packageName}>
                  {addon.name}
                  {addon.included ? " (included)" : ""}
                </Text>
                {addon.description ? (
                  <Text style={styles.packageDescription}>{addon.description}</Text>
                ) : null}
                <Text style={styles.packageMeta}>
                  {formatProposalInr(addon.unitPrice)}
                  {addon.quantity > 1 ? ` × ${addon.quantity}` : ""}
                  {addon.pricingUnit ? ` / ${addon.pricingUnit}` : ""}
                </Text>
              </View>
            ))}
          </AppCard>
        ) : null}

        {data.deliveries.length > 0 ? (
          <AppCard>
            <Text style={styles.sectionTitle}>Deliveries</Text>
            {data.deliveries.map(delivery => (
              <View key={delivery.id} style={styles.packageRow}>
                <Text style={styles.packageName}>
                  {delivery.channel} · {delivery.status}
                </Text>
                <Text style={styles.packageMeta}>
                  {delivery.recipientName ? `${delivery.recipientName} · ` : ""}
                  {delivery.recipientEmail || delivery.recipientPhoneE164 || "—"}
                </Text>
                {delivery.sentAt ? (
                  <Text style={styles.deliveryMeta}>Sent {formatDateTime(delivery.sentAt)}</Text>
                ) : null}
                {delivery.viewedAt ? (
                  <Text style={styles.deliveryMeta}>Viewed {formatDateTime(delivery.viewedAt)}</Text>
                ) : null}
                {delivery.failureReason ? (
                  <Text style={styles.deliveryFailure}>{delivery.failureReason}</Text>
                ) : null}
              </View>
            ))}
          </AppCard>
        ) : null}

        <View style={styles.actions}>
          {canEditDraft ? (
            <AppButton
              label="Edit draft"
              onPress={() =>
                navigation.navigate("CreateEditProposal", {
                  proposalId: data.id,
                  leadId: data.leadId ?? undefined
                })
              }
            />
          ) : null}
          {canEditViaReopen ? (
            <AppButton
              label="Reopen & edit"
              onPress={() =>
                Alert.alert(
                  "Reopen proposal",
                  "Reopen as draft so you can edit packages, add-ons, and client details?",
                  [
                    { text: "Cancel", style: "cancel" },
                    { text: "Reopen", onPress: () => reopenMutation.mutate(undefined) }
                  ]
                )
              }
              loading={reopenMutation.isPending}
            />
          ) : null}
          {canSendNow ? (
            <AppButton
              label={data.status === "Draft" ? "Send proposal" : "Resend proposal"}
              onPress={() => navigation.navigate("SendProposal", { proposalId: data.id })}
            />
          ) : null}
          {canAcceptNow ? (
            <AppButton
              label="Accept"
              onPress={() =>
                Alert.alert("Accept proposal", "Mark this proposal as accepted?", [
                  { text: "Cancel", style: "cancel" },
                  { text: "Accept", onPress: () => acceptMutation.mutate(undefined) }
                ])
              }
              loading={acceptMutation.isPending}
            />
          ) : null}
          {canRejectNow ? (
            <AppButton
              label="Reject"
              variant="outline"
              onPress={() =>
                Alert.alert("Reject proposal", "Mark this proposal as rejected?", [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Reject",
                    style: "destructive",
                    onPress: () => rejectMutation.mutate(undefined)
                  }
                ])
              }
              loading={rejectMutation.isPending}
            />
          ) : null}
        </View>
      </KeyboardAwareScrollView>
    </ScreenLayout>
  );
};

function DetailField({ label, value }: { label: string; value: unknown }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{displayText(value)}</Text>
    </View>
  );
}

function formatDateTime(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing(3),
    gap: theme.spacing(3)
  },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing(2)
  },
  total: {
    fontSize: 18,
    fontWeight: "800",
    color: theme.colors.text
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(2)
  },
  muted: {
    fontSize: 13,
    color: theme.colors.textSecondary
  },
  packageRow: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing(2),
    marginTop: theme.spacing(2)
  },
  packageName: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.text
  },
  packageTagline: {
    fontSize: 13,
    fontStyle: "italic",
    color: theme.colors.textSecondary,
    marginTop: 4
  },
  packageDescription: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginTop: 4,
    lineHeight: 18
  },
  packageMeta: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 4
  },
  serviceRow: {
    marginTop: 6,
    marginLeft: 4
  },
  serviceName: {
    fontSize: 13,
    color: theme.colors.text
  },
  serviceDescription: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2,
    marginLeft: 10,
    lineHeight: 16
  },
  termsBlock: {
    marginTop: 8
  },
  termsLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.textSecondary
  },
  termItem: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 4,
    lineHeight: 16
  },
  deliveryMeta: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 4
  },
  deliveryFailure: {
    fontSize: 12,
    color: theme.colors.error,
    marginTop: 4
  },
  field: {
    marginBottom: theme.spacing(2)
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary,
    marginBottom: 4
  },
  fieldValue: {
    fontSize: 15,
    color: theme.colors.text
  },
  actions: {
    gap: theme.spacing(2)
  }
});
