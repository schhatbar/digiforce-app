import React, { useMemo } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  acceptProposal,
  canReopenProposal,
  formatProposalInr,
  listProposalsByLead,
  rejectProposal,
  type ProposalRow
} from "@api/proposalsApi";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ProposalStatusBadge } from "@components/sales/ProposalStatusBadge";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import { theme } from "@theme/theme";

interface LeadProposalsPanelProps {
  leadId: string;
  leadCompanyName?: string;
}

export const LeadProposalsPanel: React.FC<LeadProposalsPanelProps> = ({
  leadId,
  leadCompanyName
}) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const {
    canViewProposals,
    canCreateProposal,
    canUpdateProposal,
    canSendProposal,
    canAcceptProposal,
    canRejectProposal
  } = usePermissions();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["sales", "proposals", leadId],
    queryFn: () => listProposalsByLead(leadId),
    enabled: canViewProposals && Boolean(leadId)
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["sales", "proposals", leadId] });
    void queryClient.invalidateQueries({ queryKey: ["sales-proposals"] });
    void queryClient.invalidateQueries({ queryKey: ["sales-leads"] });
  };

  const acceptMutation = useMutationFeedback({
    mutationFn: (id: string) => acceptProposal(id),
    successMessage: "Proposal accepted",
    onSuccess: invalidate
  });

  const rejectMutation = useMutationFeedback({
    mutationFn: (id: string) => rejectProposal(id),
    successMessage: "Proposal rejected",
    onSuccess: invalidate
  });

  const proposals = data ?? [];

  if (!canViewProposals) {
    return (
      <AppCard>
        <Text style={styles.empty}>You do not have permission to view proposals.</Text>
      </AppCard>
    );
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Text style={styles.title}>Proposals for {leadCompanyName || "this lead"}</Text>
        {canCreateProposal ? (
          <AppButton
            label="New draft"
            onPress={() =>
              navigation.navigate("CreateEditProposal", { leadId })
            }
          />
        ) : null}
      </View>

      {isLoading ? <LoadingSpinner /> : null}
      {isError ? (
        <AppCard>
          <Text style={styles.empty}>Could not load proposals.</Text>
          <AppButton label="Retry" onPress={() => void refetch()} />
        </AppCard>
      ) : null}

      {!isLoading && !isError && proposals.length === 0 ? (
        <AppCard>
          <Text style={styles.empty}>
            No proposals yet. Create one at any SPANCO stage.
          </Text>
        </AppCard>
      ) : null}

      {proposals.map(proposal => (
        <ProposalRowCard
          key={proposal.id}
          proposal={proposal}
          canUpdate={canUpdateProposal}
          canSend={canSendProposal}
          canAccept={canAcceptProposal}
          canReject={canRejectProposal}
          acceptPending={acceptMutation.isPending}
          rejectPending={rejectMutation.isPending}
          onOpen={() => navigation.navigate("ProposalDetail", { proposalId: proposal.id })}
          onEdit={() =>
            navigation.navigate("CreateEditProposal", {
              proposalId: proposal.id,
              leadId
            })
          }
          onSend={() => navigation.navigate("SendProposal", { proposalId: proposal.id })}
          onAccept={() => {
            Alert.alert("Accept proposal", "Mark this proposal as accepted?", [
              { text: "Cancel", style: "cancel" },
              {
                text: "Accept",
                onPress: () => acceptMutation.mutate(proposal.id)
              }
            ]);
          }}
          onReject={() => {
            Alert.alert("Reject proposal", "Mark this proposal as rejected?", [
              { text: "Cancel", style: "cancel" },
              {
                text: "Reject",
                style: "destructive",
                onPress: () => rejectMutation.mutate(proposal.id)
              }
            ]);
          }}
        />
      ))}
    </View>
  );
};

function ProposalRowCard({
  proposal,
  canUpdate,
  canSend,
  canAccept,
  canReject,
  acceptPending,
  rejectPending,
  onOpen,
  onEdit,
  onSend,
  onAccept,
  onReject
}: {
  proposal: ProposalRow;
  canUpdate: boolean;
  canSend: boolean;
  canAccept: boolean;
  canReject: boolean;
  acceptPending: boolean;
  rejectPending: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onSend: () => void;
  onAccept: () => void;
  onReject: () => void;
}) {
  const packageCount = proposal.packageLines.length;
  const addonCount = proposal.addonLines?.length ?? 0;
  const actions = useMemo(() => {
    const items: Array<{
      label: string;
      onPress: () => void;
      tone?: "primary" | "success" | "danger";
    }> = [];
    if (canUpdate && proposal.status === "Draft") {
      items.push({ label: "Edit", onPress: onEdit });
    }
    if (canUpdate && canReopenProposal(proposal.status)) {
      items.push({ label: "Reopen", onPress: onEdit });
    }
    if (canSend && ["Draft", "Sent", "Viewed"].includes(proposal.status)) {
      items.push({
        label: proposal.status === "Draft" ? "Send" : "Resend",
        onPress: onSend,
        tone: "primary"
      });
    }
    if (canAccept && ["Sent", "Viewed"].includes(proposal.status)) {
      items.push({ label: "Accept", onPress: onAccept, tone: "success" });
    }
    if (canReject && ["Sent", "Viewed"].includes(proposal.status)) {
      items.push({ label: "Reject", onPress: onReject, tone: "danger" });
    }
    return items;
  }, [
    canAccept,
    canReject,
    canSend,
    canUpdate,
    onAccept,
    onEdit,
    onReject,
    onSend,
    proposal.status
  ]);

  const metaParts = [
    packageCount > 0
      ? `${packageCount} package${packageCount === 1 ? "" : "s"}`
      : "No packages",
    addonCount > 0 ? `${addonCount} add-on${addonCount === 1 ? "" : "s"}` : null
  ].filter(Boolean);

  return (
    <Pressable onPress={onOpen}>
      <AppCard style={styles.card}>
        <View style={styles.rowTop}>
          <Text style={styles.version}>v{proposal.version}</Text>
          <ProposalStatusBadge status={proposal.status} />
        </View>
        <Text style={styles.total}>{formatProposalInr(proposal.total)}</Text>
        <Text style={styles.meta}>{metaParts.join(" · ")}</Text>
        {actions.length > 0 ? (
          <View style={styles.actions}>
            {actions.map(action => (
              <Pressable
                key={action.label}
                onPress={action.onPress}
                disabled={acceptPending || rejectPending}
              >
                <Text
                  style={[
                    styles.actionText,
                    action.tone === "primary" && styles.actionPrimary,
                    action.tone === "success" && styles.actionSuccess,
                    action.tone === "danger" && styles.actionDanger
                  ]}
                >
                  {action.label}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </AppCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: theme.spacing(2)
  },
  header: {
    gap: theme.spacing(2)
  },
  title: {
    fontSize: 14,
    fontWeight: "700",
    color: "#5b21b6"
  },
  empty: {
    fontSize: 14,
    color: theme.colors.textSecondary
  },
  card: {
    marginBottom: theme.spacing(1)
  },
  rowTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing(1)
  },
  version: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text
  },
  total: {
    fontSize: 15,
    fontWeight: "600",
    color: theme.colors.text
  },
  meta: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 4
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: theme.spacing(2)
  },
  actionText: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.colors.text
  },
  actionPrimary: {
    color: theme.colors.primary
  },
  actionSuccess: {
    color: theme.colors.success
  },
  actionDanger: {
    color: theme.colors.error
  }
});
