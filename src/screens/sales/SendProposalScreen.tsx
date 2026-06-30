import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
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
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import { theme } from "@theme/theme";
import { PROPOSAL_WHATSAPP_SEND_ENABLED } from "@config/appConfig";

type SendChannel = "email" | "whatsapp";

export const SendProposalScreen: React.FC = () => {
  const { proposalId } = useRoute<RouteProp<RootStackParamList, "SendProposal">>().params;
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const { canSendProposal } = usePermissions();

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

  React.useEffect(() => {
    if (!proposal) return;
    setRecipientName(proposal.clientSnapshot.contact || "");
    setRecipientEmail(proposal.clientSnapshot.email || "");
    setRecipientPhone(proposal.clientSnapshot.phone || "");
  }, [proposal]);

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
      if (proposal?.leadId) {
        void queryClient.invalidateQueries({
          queryKey: ["sales", "proposals", proposal.leadId]
        });
      }
      navigation.replace("ProposalDetail", { proposalId });
    }
  });

  const handleSend = () => {
    if (channel === "email" && !recipientEmail.trim()) {
      Alert.alert("Validation", "Email address is required.");
      return;
    }
    if (channel === "whatsapp" && !recipientPhone.trim()) {
      Alert.alert("Validation", "WhatsApp number is required (E.164 format, e.g. +919876543210).");
      return;
    }
    sendMutation.mutate(undefined);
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
      <KeyboardAwareScrollView
        contentContainerStyle={styles.content}
      >
        <ScreenHeader
          title="Send proposal"
          subtitle={`${proposal.clientSnapshot.company || "Client"} · ${formatProposalInr(proposal.total)}`}
          icon="send-outline"
        />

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

        <AppCard>
          <Text style={styles.previewTitle}>Proposal summary</Text>
          <Text style={styles.previewLine}>
            {proposal.packageLines.length} package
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
              Client link base: {deliveryConfig.proposalPublicBaseUrl}
            </Text>
          ) : null}
          {proposal.packageLines.map((line, index) => (
            <Text key={`${line.packageName}-${index}`} style={styles.previewItem}>
              • {line.packageName}
              {line.tagline ? ` — ${line.tagline}` : ""}
            </Text>
          ))}
          {(proposal.addonLines?.length ?? 0) > 0
            ? proposal.addonLines.map((addon, index) => (
                <Text key={`${addon.name}-${index}`} style={styles.previewItem}>
                  + {addon.name}
                </Text>
              ))
            : null}
        </AppCard>

        <AppButton
          label={sendMutation.isPending ? "Sending..." : "Send proposal"}
          onPress={handleSend}
          loading={sendMutation.isPending}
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
