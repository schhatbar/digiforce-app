import React, { useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  formatProposalInr,
  getProposal,
  getProposalDeliveryConfig,
  sendProposal
} from "@api/proposalsApi";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { AppTextInput } from "@components/ui/AppTextInput";
import { KeyboardAwareScrollView } from "@components/ui/KeyboardAwareScrollView";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { useAppToast } from "@hooks/useAppToast";
import { useAuth } from "@hooks/useAuth";
import { useNavigationBottomPadding } from "@hooks/useLayoutInsets";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import {
  buildProposalEmailSubject,
  describeProposalEmailDelivery,
  PROPOSAL_PACKAGES_REQUIRED_MESSAGE,
  proposalReadyToSend
} from "@utils/proposalSend";
import { ProposalShareLinkCard } from "@components/sales/ProposalShareLinkCard";
import { theme } from "@theme/theme";
import { PROPOSAL_WHATSAPP_SEND_ENABLED } from "@config/appConfig";

type SendChannel = "email" | "whatsapp";

export const SendProposalScreen: React.FC = () => {
  const {
    proposalId,
    leadId: routeLeadId,
    leadContactName,
    leadEmail,
    leadPhone
  } = useRoute<RouteProp<RootStackParamList, "SendProposal">>().params;
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const { canSendProposal } = usePermissions();
  const { user } = useAuth();
  const toast = useAppToast();
  const scrollBottomPadding = useNavigationBottomPadding({ extra: 96 });

  const [channel, setChannel] = useState<SendChannel>("email");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");

  const { data: proposal, isLoading } = useQuery({
    queryKey: ["sales", "proposal", proposalId],
    queryFn: () => getProposal(proposalId),
    enabled: canSendProposal
  });

  const { data: deliveryConfig } = useQuery({
    queryKey: ["sales", "proposal-delivery-config"],
    queryFn: getProposalDeliveryConfig,
    enabled: canSendProposal
  });

  const salesPersonName = user?.name || user?.email || "";
  const companyName = proposal?.clientSnapshot.company || "Client";
  const canSend = proposalReadyToSend(proposal?.packageLines);
  const isResend = proposal?.status != null && proposal.status !== "Draft";

  React.useEffect(() => {
    if (!proposal) return;
    setRecipientName(
      proposal.clientSnapshot.contact?.trim() ||
        leadContactName?.trim() ||
        ""
    );
    setRecipientEmail(
      proposal.clientSnapshot.email?.trim() || leadEmail?.trim() || ""
    );
    setRecipientPhone(
      proposal.clientSnapshot.phone?.trim() || leadPhone?.trim() || ""
    );
  }, [proposal, leadContactName, leadEmail, leadPhone]);

  const emailPreview = useMemo(
    () =>
      describeProposalEmailDelivery({
        companyName,
        salesPersonName,
        proposalPublicBaseUrl: deliveryConfig?.proposalPublicBaseUrl
      }),
    [companyName, deliveryConfig?.proposalPublicBaseUrl, salesPersonName]
  );

  const sendMutation = useMutationFeedback({
    mutationFn: () =>
      sendProposal(proposalId, {
        channel,
        recipientName: recipientName.trim() || undefined,
        recipientEmail: channel === "email" ? recipientEmail.trim() : undefined,
        recipientPhoneE164: channel === "whatsapp" ? recipientPhone.trim() : undefined
      }),
    successMessage:
      channel === "whatsapp" ? "Proposal sent on WhatsApp" : "Proposal sent by email",
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["sales", "proposal", proposalId] });
      void queryClient.invalidateQueries({ queryKey: ["sales-proposals"] });
      const leadId = routeLeadId || proposal?.leadId;
      if (leadId) {
        void queryClient.invalidateQueries({
          queryKey: ["sales", "proposals", leadId]
        });
        void queryClient.invalidateQueries({ queryKey: ["sales-leads"] });
      }
      navigation.replace("ProposalDetail", { proposalId });
    }
  });

  const handleSend = () => {
    if (!canSend) {
      toast.error(PROPOSAL_PACKAGES_REQUIRED_MESSAGE);
      return;
    }
    if (channel === "email" && !recipientEmail.trim()) {
      Alert.alert("Validation", "Email address is required.");
      return;
    }
    if (channel === "whatsapp" && !recipientPhone.trim()) {
      Alert.alert("Validation", "WhatsApp number is required (E.164 format, e.g. +919876543210).");
      return;
    }

    const subject = buildProposalEmailSubject(companyName, salesPersonName);
    Alert.alert(
      isResend ? "Resend proposal" : "Send proposal",
      channel === "email"
        ? `Send the same branded A4 proposal email as the portal?\n\nTo: ${recipientEmail.trim()}\nSubject: ${subject}`
        : `Send proposal link on WhatsApp to ${recipientPhone.trim()}?`,
      [
        { text: "Cancel", style: "cancel" },
        { text: isResend ? "Resend" : "Send", onPress: () => sendMutation.mutate(undefined) }
      ]
    );
  };

  if (!canSendProposal) {
    return (
      <ScreenLayout>
        <ScreenHeader title="Send proposal" subtitle="No permission" />
      </ScreenLayout>
    );
  }

  if (isLoading || proposal == null) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout variant="content">
      <KeyboardAwareScrollView contentContainerStyle={[styles.content, { paddingBottom: scrollBottomPadding }]}>
        <ScreenHeader
          title={isResend ? "Resend proposal" : "Send proposal"}
          subtitle={`${companyName} · ${formatProposalInr(proposal.total)}`}
          icon="send-outline"
        />

        {!canSend ? (
          <AppCard style={styles.warnCard}>
            <Text style={styles.warnTitle}>Packages required</Text>
            <Text style={styles.warnText}>{PROPOSAL_PACKAGES_REQUIRED_MESSAGE}</Text>
            <AppButton
              label="Edit proposal"
              variant="outline"
              onPress={() =>
                navigation.navigate("CreateEditProposal", {
                  proposalId,
                  leadId: routeLeadId || proposal.leadId || undefined
                })
              }
            />
          </AppCard>
        ) : null}

        <AppCard>
          <View style={styles.channelRow}>
            <ChannelChip
              label="Email"
              active={channel === "email"}
              onPress={() => setChannel("email")}
            />
            {PROPOSAL_WHATSAPP_SEND_ENABLED ? (
              <ChannelChip
                label="WhatsApp"
                active={channel === "whatsapp"}
                onPress={() => setChannel("whatsapp")}
              />
            ) : (
              <ChannelChip label="WhatsApp" disabled subtitle="Coming soon" />
            )}
          </View>

          <AppTextInput
            label="Recipient name"
            value={recipientName}
            onChangeText={setRecipientName}
          />

          {channel === "email" ? (
            <AppTextInput
              label="Email address *"
              value={recipientEmail}
              onChangeText={setRecipientEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          ) : (
            <>
              <AppTextInput
                label="WhatsApp number (E.164) *"
                value={recipientPhone}
                onChangeText={setRecipientPhone}
                placeholder="+919876543210"
                keyboardType="phone-pad"
              />
              {deliveryConfig?.whatsappDisplayNumber ? (
                <Text style={styles.hint}>
                  From: {deliveryConfig.whatsappDisplayNumber}
                  {!deliveryConfig.whatsappConfigured ? " (not configured)" : ""}
                </Text>
              ) : null}
            </>
          )}

          {deliveryConfig?.emailFrom && channel === "email" ? (
            <Text style={styles.hint}>From: {deliveryConfig.emailFrom}</Text>
          ) : null}
        </AppCard>

        <ProposalShareLinkCard proposal={proposal} />

        {channel === "email" ? (
          <AppCard style={styles.emailCard}>
            <View style={styles.emailCardHeader}>
              <Ionicons name="mail-outline" size={18} color={theme.colors.primary} />
              <Text style={styles.emailCardTitle}>Same email as portal</Text>
            </View>
            <Text style={styles.emailSubjectLabel}>Subject</Text>
            <Text style={styles.emailSubject}>{emailPreview.subject}</Text>
            <Text style={styles.emailBulletsTitle}>Client receives</Text>
            {emailPreview.bullets.map(item => (
              <View key={item} style={styles.bulletRow}>
                <Text style={styles.bulletMark}>✔</Text>
                <Text style={styles.bulletText}>{item}</Text>
              </View>
            ))}
          </AppCard>
        ) : null}

        <AppCard>
          <Text style={styles.previewTitle}>Saved proposal snapshot</Text>
          <Text style={styles.previewLine}>
            v{proposal.version} · {proposal.packageLines.length} package
            {proposal.packageLines.length === 1 ? "" : "s"}
            {(proposal.addonLines?.length ?? 0) > 0
              ? ` · ${proposal.addonLines.length} add-on${proposal.addonLines.length === 1 ? "" : "s"}`
              : ""}{" "}
            · {formatProposalInr(proposal.total)}
          </Text>
          {proposal.publicViewExpiresAt ? (
            <Text style={styles.previewLine}>
              Link valid until{" "}
              {new Date(proposal.publicViewExpiresAt).toISOString().slice(0, 10)}
            </Text>
          ) : null}
          {deliveryConfig?.proposalPublicBaseUrl ? (
            <Text style={styles.hint}>
              Client links use {deliveryConfig.proposalPublicBaseUrl}
            </Text>
          ) : null}
          {proposal.packageLines.map((line, index) => (
            <Text key={`${line.packageName}-${index}`} style={styles.previewItem}>
              • {line.packageName}
              {line.tagline ? ` — ${line.tagline}` : ""}
            </Text>
          ))}
        </AppCard>

        <AppButton
          label={
            sendMutation.isPending
              ? "Sending..."
              : isResend
                ? "Resend proposal"
                : "Send proposal"
          }
          onPress={handleSend}
          loading={sendMutation.isPending}
          disabled={!canSend}
        />
      </KeyboardAwareScrollView>
    </ScreenLayout>
  );
};

function ChannelChip({
  label,
  active,
  onPress,
  disabled = false,
  subtitle
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  subtitle?: string;
}) {
  return (
    <Pressable
      style={[
        styles.channelChip,
        active && styles.channelChipActive,
        disabled && styles.channelChipDisabled
      ]}
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
    >
      <Text
        style={[
          styles.channelChipText,
          active && styles.channelChipTextActive,
          disabled && styles.channelChipTextDisabled
        ]}
      >
        {label}
      </Text>
      {subtitle ? <Text style={styles.channelChipSubtitle}>{subtitle}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing(3),
    gap: theme.spacing(3)
  },
  warnCard: {
    backgroundColor: "#fffbeb",
    borderColor: "#fcd34d",
    gap: theme.spacing(2)
  },
  warnTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#92400e"
  },
  warnText: {
    fontSize: 14,
    color: "#78350f",
    lineHeight: 20
  },
  channelRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: theme.spacing(2)
  },
  channelChip: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center"
  },
  channelChipActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight
  },
  channelChipText: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.textSecondary
  },
  channelChipTextActive: {
    color: theme.colors.primaryDark
  },
  channelChipDisabled: {
    backgroundColor: theme.colors.surface,
    opacity: 0.85
  },
  channelChipTextDisabled: {
    color: theme.colors.textSecondary
  },
  channelChipSubtitle: {
    fontSize: 10,
    color: theme.colors.textSecondary,
    marginTop: 2
  },
  hint: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing(1)
  },
  emailCard: {
    backgroundColor: "#eef2ff",
    borderColor: "#c7d2fe",
    gap: theme.spacing(1.5)
  },
  emailCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4
  },
  emailCardTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.primaryDark
  },
  emailSubjectLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.4
  },
  emailSubject: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.text,
    marginBottom: theme.spacing(1)
  },
  emailBulletsTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    marginTop: theme.spacing(1)
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: 6
  },
  bulletMark: {
    fontSize: 11,
    color: "#059669",
    marginTop: 1
  },
  bulletText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.text
  },
  previewTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(1)
  },
  previewLine: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(1)
  },
  previewItem: {
    fontSize: 13,
    color: theme.colors.text,
    marginTop: 4
  }
});
