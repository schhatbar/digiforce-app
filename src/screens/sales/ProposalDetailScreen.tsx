import React, { useCallback, useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  canReopenProposal,
  formatProposalInr,
  getProposal,
  reopenProposal,
  type ProposalAddonLine,
  type ProposalDetail,
  type ProposalPackageLine
} from "@api/proposalsApi";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { KeyboardAwareScrollView } from "@components/ui/KeyboardAwareScrollView";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ProposalStatusBadge } from "@components/sales/ProposalStatusBadge";
import { ProposalTotalsCard } from "@components/sales/ProposalTotalsCard";
import { SegmentedTabs } from "@components/ui/SegmentedTabs";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { useNavigationBottomPadding } from "@hooks/useLayoutInsets";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import { displayText } from "@utils/displayValue";
import { isoDateFromApiDate } from "@utils/proposalValidity";
import { theme } from "@theme/theme";

type DetailTab = "overview" | "items" | "tracking";

const STATUS_HERO: Record<string, { bg: string; border: string; accent: string }> = {
  Draft: { bg: "#F8FAFC", border: "#CBD5E1", accent: "#475569" },
  Sent: { bg: "#EFF6FF", border: "#BFDBFE", accent: "#1D4ED8" },
  Viewed: { bg: "#EEF2FF", border: "#C7D2FE", accent: "#4338CA" },
  Accepted: { bg: "#ECFDF5", border: "#A7F3D0", accent: "#047857" },
  Rejected: { bg: "#FEF2F2", border: "#FECACA", accent: "#B91C1C" }
};

export const ProposalDetailScreen: React.FC = () => {
  const { proposalId } = useRoute<RouteProp<RootStackParamList, "ProposalDetail">>().params;
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const scrollBottomPadding = useNavigationBottomPadding();
  const [activeTab, setActiveTab] = useState<DetailTab>("overview");
  const { canUpdateProposal, canSendProposal } = usePermissions();

  const { data, isLoading } = useQuery({
    queryKey: ["sales", "proposal", proposalId],
    queryFn: () => getProposal(proposalId)
  });

  const invalidate = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["sales", "proposal", proposalId] });
    void queryClient.invalidateQueries({ queryKey: ["sales-proposals"] });
    if (data?.leadId) {
      void queryClient.invalidateQueries({ queryKey: ["sales", "proposals", data.leadId] });
    }
    void queryClient.invalidateQueries({ queryKey: ["sales-leads"] });
  }, [data?.leadId, proposalId, queryClient]);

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

  const trackingCount = useMemo(() => {
    if (!data) return 0;
    let count = data.deliveries.length;
    if (data.status === "Accepted" || data.clientAcceptedByName || data.clientAcceptedByEmail) {
      count += 1;
    }
    if (data.status === "Rejected" && data.rejectedAt) count += 1;
    return count;
  }, [data]);

  if (isLoading || data == null) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  const company = data.clientSnapshot.company || "Proposal";
  const hero = STATUS_HERO[data.status] ?? STATUS_HERO.Draft;
  const isDraft = data.status === "Draft";
  const needsReopen = canReopenProposal(data.status);
  const canEditDraft = canUpdateProposal && isDraft;
  const canEditViaReopen = canUpdateProposal && needsReopen;
  const canSendNow = canSendProposal && ["Draft", "Sent", "Viewed"].includes(data.status);
  const linkExpiry = isoDateFromApiDate(data.publicViewExpiresAt);
  const itemCount = data.packageLines.length + (data.addonLines?.length ?? 0);
  const showActions = canEditDraft || canEditViaReopen || canSendNow;

  return (
    <ScreenLayout variant="content" style={styles.screen}>
      <KeyboardAwareScrollView
        contentContainerStyle={[styles.content, { paddingBottom: scrollBottomPadding }]}
      >
        <ScreenHeader
          title="Proposal"
          subtitle={`${company} · v${data.version}`}
          icon="document-text-outline"
        />

        <AppCard
          style={[
            styles.heroCard,
            { backgroundColor: hero.bg, borderColor: hero.border, borderLeftColor: hero.accent }
          ]}
        >
          <View style={styles.heroTop}>
            <View style={styles.heroTitleCol}>
              <Text style={styles.heroCompany} numberOfLines={2}>
                {company}
              </Text>
              <Text style={styles.heroSubtitle}>
                v{data.version}
                {data.leadCompanyName ? ` · ${data.leadCompanyName}` : data.leadId ? " · Linked lead" : " · Standalone"}
              </Text>
            </View>
            <ProposalStatusBadge status={data.status} />
          </View>
          <Text style={[styles.heroTotal, { color: hero.accent }]}>{formatProposalInr(data.total)}</Text>
          <ProposalTotalsCard
            subtotal={data.subtotal}
            tax={data.tax}
            total={data.total}
            includeGst={data.includeGst}
            compact
          />
        </AppCard>

        <SegmentedTabs
          activeId={activeTab}
          onChange={id => setActiveTab(id as DetailTab)}
          options={[
            { id: "overview", label: "Overview" },
            { id: "items", label: "Items", badge: itemCount },
            { id: "tracking", label: "Tracking", badge: trackingCount }
          ]}
        />

        {activeTab === "overview" ? (
          <OverviewTab data={data} linkExpiry={linkExpiry} onOpenLead={data.leadId ? () => navigation.navigate("LeadDetail", { leadId: data.leadId! }) : undefined} />
        ) : null}

        {activeTab === "items" ? <ItemsTab data={data} /> : null}

        {activeTab === "tracking" ? <TrackingTab data={data} /> : null}

        {showActions ? (
          <View style={styles.actionBar}>
            {canEditDraft ? (
              <AppButton
                label="Edit"
                onPress={() =>
                  navigation.navigate("CreateEditProposal", {
                    proposalId: data.id,
                    leadId: data.leadId ?? undefined
                  })
                }
                style={styles.actionBtn}
              />
            ) : null}
            {canEditViaReopen ? (
              <AppButton
                label="Reopen"
                variant="outline"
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
                style={styles.actionBtn}
              />
            ) : null}
            {canSendNow ? (
              <AppButton
                label={data.status === "Draft" ? "Send" : "Resend"}
                onPress={() =>
                  navigation.navigate("SendProposal", {
                    proposalId: data.id,
                    leadId: data.leadId ?? undefined
                  })
                }
                style={styles.actionBtn}
              />
            ) : null}
          </View>
        ) : null}
      </KeyboardAwareScrollView>
    </ScreenLayout>
  );
};

function OverviewTab({
  data,
  linkExpiry,
  onOpenLead
}: {
  data: ProposalDetail;
  linkExpiry: string | null;
  onOpenLead?: () => void;
}) {
  return (
    <View style={styles.tabBody}>
      <AppCard>
        <Text style={styles.sectionTitle}>Client details</Text>
        <InfoGrid
          rows={[
            { label: "Contact", value: data.clientSnapshot.contact },
            { label: "Email", value: data.clientSnapshot.email },
            { label: "Phone", value: data.clientSnapshot.phone },
            { label: "GSTIN", value: data.clientSnapshot.gst }
          ]}
        />
      </AppCard>

      <AppCard>
        <Text style={styles.sectionTitle}>Proposal settings</Text>
        <InfoGrid
          rows={[
            { label: "GST", value: data.includeGst ? "Included (18%)" : "Excluded" },
            { label: "Link valid until", value: linkExpiry },
            { label: "Sent at", value: data.sentAt ? formatDateTime(data.sentAt) : null }
          ]}
        />
        {data.notes ? (
          <View style={styles.notesBlock}>
            <Text style={styles.notesLabel}>Internal notes</Text>
            <Text style={styles.notesValue}>{data.notes}</Text>
          </View>
        ) : null}
      </AppCard>

      {data.leadId && onOpenLead ? (
        <Pressable style={styles.leadLinkCard} onPress={onOpenLead}>
          <Ionicons name="link-outline" size={18} color={theme.colors.primary} />
          <View style={styles.leadLinkText}>
            <Text style={styles.leadLinkTitle}>Open linked lead</Text>
            <Text style={styles.leadLinkMeta} numberOfLines={1}>
              {data.leadCompanyName || "View lead in pipeline"}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.colors.textSecondary} />
        </Pressable>
      ) : null}
    </View>
  );
}

function ItemsTab({ data }: { data: ProposalDetail }) {
  return (
    <View style={styles.tabBody}>
      <AppCard>
        <Text style={styles.sectionTitle}>Packages ({data.packageLines.length})</Text>
        {data.packageLines.length === 0 ? (
          <Text style={styles.muted}>No package lines.</Text>
        ) : (
          data.packageLines.map((line, index) => (
            <CollapsiblePackageLine key={`${line.packageId || "custom"}-${index}`} line={line} />
          ))
        )}
      </AppCard>

      {(data.addonLines?.length ?? 0) > 0 ? (
        <AppCard>
          <Text style={styles.sectionTitle}>Add-ons ({data.addonLines.length})</Text>
          {data.addonLines.map((addon, index) => (
            <CollapsibleAddonLine key={`${addon.addonId || addon.name}-${index}`} addon={addon} />
          ))}
        </AppCard>
      ) : null}
    </View>
  );
}

function TrackingTab({ data }: { data: ProposalDetail }) {
  const hasAcceptance =
    data.status === "Accepted" || data.clientAcceptedByName || data.clientAcceptedByEmail;
  const hasRejection = data.status === "Rejected" && data.rejectedAt;
  const hasDeliveries = data.deliveries.length > 0;

  if (!hasAcceptance && !hasRejection && !hasDeliveries) {
    return (
      <View style={styles.tabBody}>
        <AppCard>
          <Text style={styles.muted}>No delivery or client response activity yet.</Text>
        </AppCard>
      </View>
    );
  }

  return (
    <View style={styles.tabBody}>
      {hasDeliveries ? (
        <AppCard>
          <Text style={styles.sectionTitle}>Deliveries</Text>
          {data.deliveries.map(delivery => (
            <View key={delivery.id} style={styles.trackingRow}>
              <Text style={styles.trackingTitle}>
                {delivery.channel} · {delivery.status}
              </Text>
              <Text style={styles.trackingMeta}>
                {delivery.recipientName ? `${delivery.recipientName} · ` : ""}
                {delivery.recipientEmail || delivery.recipientPhoneE164 || "—"}
              </Text>
              {delivery.sentAt ? (
                <Text style={styles.trackingMeta}>Sent {formatDateTime(delivery.sentAt)}</Text>
              ) : null}
              {delivery.viewedAt ? (
                <Text style={styles.trackingMeta}>Viewed {formatDateTime(delivery.viewedAt)}</Text>
              ) : null}
              {delivery.failureReason ? (
                <Text style={styles.trackingError}>{delivery.failureReason}</Text>
              ) : null}
            </View>
          ))}
        </AppCard>
      ) : null}

      {hasAcceptance ? (
        <AppCard>
          <Text style={styles.sectionTitle}>Client acceptance</Text>
          <InfoGrid
            rows={[
              { label: "Accepted at", value: data.acceptedAt ? formatDateTime(data.acceptedAt) : null },
              { label: "Accepted by", value: data.clientAcceptedByName },
              { label: "Email", value: data.clientAcceptedByEmail },
              { label: "Note", value: data.clientAcceptanceNote },
              {
                label: "Meeting at",
                value: data.clientMeetingAt ? formatDateTime(data.clientMeetingAt) : null
              }
            ]}
          />
        </AppCard>
      ) : null}

      {hasRejection ? (
        <AppCard>
          <Text style={styles.sectionTitle}>Rejection</Text>
          <InfoGrid rows={[{ label: "Rejected at", value: formatDateTime(data.rejectedAt!) }]} />
        </AppCard>
      ) : null}
    </View>
  );
}

function CollapsiblePackageLine({ line }: { line: ProposalPackageLine }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.collapsible}>
      <Pressable style={styles.collapsibleHeader} onPress={() => setOpen(v => !v)}>
        <View style={styles.collapsibleTitleCol}>
          <Text style={styles.packageName}>{line.packageName}</Text>
          <Text style={styles.packageMeta}>
            {line.services.length} service{line.services.length === 1 ? "" : "s"} ·{" "}
            {formatProposalInr(line.packagePrice)}
          </Text>
        </View>
        <Ionicons
          name={open ? "chevron-up" : "chevron-down"}
          size={18}
          color={theme.colors.textSecondary}
        />
      </Pressable>
      {open ? (
        <View style={styles.collapsibleBody}>
          {line.tagline ? <Text style={styles.packageTagline}>{line.tagline}</Text> : null}
          {line.description ? <Text style={styles.packageDescription}>{line.description}</Text> : null}
          {line.services.map((svc, svcIndex) => (
            <Text key={`${svc.serviceId || svc.serviceName}-${svcIndex}`} style={styles.serviceName}>
              • {svc.serviceName}
              {svc.quantity > 1 ? ` × ${svc.quantity}` : ""}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function CollapsibleAddonLine({ addon }: { addon: ProposalAddonLine }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.collapsible}>
      <Pressable style={styles.collapsibleHeader} onPress={() => setOpen(v => !v)}>
        <View style={styles.collapsibleTitleCol}>
          <Text style={styles.packageName}>
            {addon.name}
            {addon.included ? " (included)" : ""}
          </Text>
          <Text style={styles.packageMeta}>
            {formatProposalInr(addon.unitPrice)}
            {addon.quantity > 1 ? ` × ${addon.quantity}` : ""}
          </Text>
        </View>
        <Ionicons
          name={open ? "chevron-up" : "chevron-down"}
          size={18}
          color={theme.colors.textSecondary}
        />
      </Pressable>
      {open && addon.description ? (
        <View style={styles.collapsibleBody}>
          <Text style={styles.packageDescription}>{addon.description}</Text>
        </View>
      ) : null}
    </View>
  );
}

function InfoGrid({ rows }: { rows: Array<{ label: string; value: unknown }> }) {
  const visible = rows.filter(row => displayText(row.value) !== "—");
  if (visible.length === 0) {
    return <Text style={styles.muted}>No details.</Text>;
  }
  return (
    <View style={styles.infoGrid}>
      {visible.map(row => (
        <View key={row.label} style={styles.infoCell}>
          <Text style={styles.infoLabel}>{row.label}</Text>
          <Text style={styles.infoValue}>{displayText(row.value)}</Text>
        </View>
      ))}
    </View>
  );
}

function formatDateTime(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString();
}

const styles = StyleSheet.create({
  screen: {
    flex: 1
  },
  content: {
    padding: theme.spacing(3),
    gap: theme.spacing(3)
  },
  heroCard: {
    borderLeftWidth: 4,
    gap: theme.spacing(2)
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: theme.spacing(2)
  },
  heroTitleCol: {
    flex: 1,
    minWidth: 0
  },
  heroCompany: {
    fontSize: 20,
    fontWeight: "800",
    color: theme.colors.text
  },
  heroSubtitle: {
    marginTop: 4,
    fontSize: 13,
    color: theme.colors.textSecondary
  },
  heroTotal: {
    fontSize: 28,
    fontWeight: "800"
  },
  tabBody: {
    gap: theme.spacing(3)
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
  infoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing(2)
  },
  infoCell: {
    width: "47%",
    minWidth: 140
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.3
  },
  infoValue: {
    marginTop: 4,
    fontSize: 14,
    color: theme.colors.text,
    lineHeight: 20
  },
  notesBlock: {
    marginTop: theme.spacing(2),
    paddingTop: theme.spacing(2),
    borderTopWidth: 1,
    borderTopColor: theme.colors.border
  },
  notesLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    marginBottom: 4
  },
  notesValue: {
    fontSize: 14,
    color: theme.colors.text,
    lineHeight: 20
  },
  leadLinkCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(2),
    padding: theme.spacing(3),
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface
  },
  leadLinkText: {
    flex: 1,
    minWidth: 0
  },
  leadLinkTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.primaryDark
  },
  leadLinkMeta: {
    marginTop: 2,
    fontSize: 12,
    color: theme.colors.textSecondary
  },
  collapsible: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing(2),
    marginTop: theme.spacing(2)
  },
  collapsibleHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(2)
  },
  collapsibleTitleCol: {
    flex: 1,
    minWidth: 0
  },
  collapsibleBody: {
    marginTop: theme.spacing(2),
    gap: 4
  },
  packageName: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.text
  },
  packageTagline: {
    fontSize: 13,
    fontStyle: "italic",
    color: theme.colors.textSecondary
  },
  packageDescription: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18
  },
  packageMeta: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 4
  },
  serviceName: {
    fontSize: 13,
    color: theme.colors.text,
    marginTop: 4
  },
  trackingRow: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing(2),
    marginTop: theme.spacing(2)
  },
  trackingTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.text
  },
  trackingMeta: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 4
  },
  trackingError: {
    fontSize: 12,
    color: theme.colors.error,
    marginTop: 4
  },
  actionBar: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing(2),
    marginTop: theme.spacing(1)
  },
  actionBtn: {
    flexGrow: 1,
    minWidth: "30%"
  }
});
