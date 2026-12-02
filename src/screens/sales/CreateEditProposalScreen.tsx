import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  canReopenProposal,
  createProposal,
  createProposalForLead,
  getProposal,
  getProposalDefaults,
  reopenProposal,
  updateProposal
} from "@api/proposalsApi";
import { getSalesLeadById } from "@api/salesApi";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { AppDatePicker } from "@components/ui/AppDatePicker";
import { AppTextInput } from "@components/ui/AppTextInput";
import { KeyboardAwareScrollView } from "@components/ui/KeyboardAwareScrollView";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ProposalAddonsEditor } from "@components/sales/ProposalAddonsEditor";
import { ProposalPackageLinesEditor } from "@components/sales/ProposalPackageLinesEditor";
import { LeadSearchPicker } from "@components/sales/LeadSearchPicker";
import { ProposalTotalsCard } from "@components/sales/ProposalTotalsCard";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { useAppToast } from "@hooks/useAppToast";
import { useNavigationBottomPadding } from "@hooks/useLayoutInsets";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import type { SalesLead } from "@types/domain";
import {
  editableAddonLinesToApiPayload,
  savedAddonLinesToEditable,
  type EditableProposalAddonLine
} from "@utils/proposalAddonLines";
import {
  computeEditableProposalTotals,
  editableLinesToApiPayload,
  formatInr,
  hasEditableProposalPackageContent,
  savedProposalLinesToEditable,
  type EditableProposalPackageLine
} from "@utils/proposalPackageLines";
import { PROPOSAL_PACKAGES_REQUIRED_MESSAGE } from "@utils/proposalSend";
import {
  addDaysToIsoDate,
  DEFAULT_VALIDITY_DAYS,
  isoDateFromApiDate,
  minValidUntilIsoDate
} from "@utils/proposalValidity";
import { theme } from "@theme/theme";

type LinkMode = "standalone" | "lead";

function parseValidUntilDate(iso: string): Date | null {
  if (!iso) return null;
  const d = new Date(`${iso}T12:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export const CreateEditProposalScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, "CreateEditProposal">>();
  const queryClient = useQueryClient();
  const { canCreateProposal, canUpdateProposal } = usePermissions();

  const proposalId = route.params?.proposalId;
  const initialLeadId = route.params?.leadId;
  const isEdit = Boolean(proposalId);

  const [linkMode, setLinkMode] = useState<LinkMode>(initialLeadId ? "lead" : "standalone");
  const [selectedLead, setSelectedLead] = useState<SalesLead | null>(null);
  const [company, setCompany] = useState("");
  const [contact, setContact] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [gst, setGst] = useState("");
  const [notes, setNotes] = useState("");
  const [includeGst, setIncludeGst] = useState(true);
  const [packageLines, setPackageLines] = useState<EditableProposalPackageLine[]>([]);
  const [addonLines, setAddonLines] = useState<EditableProposalAddonLine[]>([]);
  const [validUntil, setValidUntil] = useState<Date | null>(null);
  const [needsReopen, setNeedsReopen] = useState(false);

  const { data: existing, isLoading: loadingExisting } = useQuery({
    queryKey: ["sales", "proposal", proposalId],
    queryFn: () => getProposal(String(proposalId)),
    enabled: isEdit
  });

  const { data: defaults } = useQuery({
    queryKey: ["sales", "proposal-defaults"],
    queryFn: getProposalDefaults
  });

  const linkValidityDays = defaults?.linkValidityDays ?? DEFAULT_VALIDITY_DAYS;
  const scrollBottomPadding = useNavigationBottomPadding({ extra: 88 });
  const toast = useAppToast();

  const { data: initialLead } = useQuery({
    queryKey: ["sales-lead", initialLeadId],
    queryFn: () => getSalesLeadById(String(initialLeadId)),
    enabled: !isEdit && Boolean(initialLeadId) && selectedLead == null
  });

  useEffect(() => {
    if (!initialLeadId || selectedLead != null || !initialLead) return;
    setSelectedLead(initialLead);
  }, [initialLeadId, initialLead, selectedLead]);

  const selectedLeadId = selectedLead?.id ?? "";

  useEffect(() => {
    if (!existing) return;
    setNeedsReopen(canReopenProposal(existing.status));
    setLinkMode(existing.leadId ? "lead" : "standalone");
    setSelectedLead(null);
    setCompany(existing.clientSnapshot.company ?? "");
    setContact(existing.clientSnapshot.contact ?? "");
    setEmail(existing.clientSnapshot.email ?? "");
    setPhone(existing.clientSnapshot.phone ?? "");
    setGst(existing.clientSnapshot.gst ?? "");
    setNotes(existing.notes ?? "");
    setIncludeGst(existing.includeGst !== false);
    setPackageLines(savedProposalLinesToEditable(existing.packageLines));
    setAddonLines(savedAddonLinesToEditable(existing.addonLines));
    const expiry =
      isoDateFromApiDate(existing.publicViewExpiresAt) ||
      addDaysToIsoDate(linkValidityDays);
    setValidUntil(parseValidUntilDate(expiry));
  }, [existing, linkValidityDays]);

  useEffect(() => {
    if (isEdit || validUntil != null) return;
    setValidUntil(parseValidUntilDate(addDaysToIsoDate(linkValidityDays)));
  }, [isEdit, linkValidityDays, validUntil]);

  useEffect(() => {
    if (isEdit || linkMode !== "lead" || selectedLead == null) return;
    setCompany(selectedLead.companyName ?? "");
    setContact(selectedLead.contactName ?? "");
    setEmail(selectedLead.email ?? "");
    setPhone(selectedLead.phone ?? "");
  }, [isEdit, linkMode, selectedLead]);

  const totals = computeEditableProposalTotals(packageLines, includeGst, addonLines);

  const invalidate = (leadId?: string | null) => {
    void queryClient.invalidateQueries({ queryKey: ["sales-proposals"] });
    if (proposalId) {
      void queryClient.invalidateQueries({ queryKey: ["sales", "proposal", proposalId] });
    }
    if (leadId) {
      void queryClient.invalidateQueries({ queryKey: ["sales", "proposals", leadId] });
    }
    void queryClient.invalidateQueries({ queryKey: ["sales-leads"] });
  };

  const reopenMutation = useMutationFeedback({
    mutationFn: () => reopenProposal(String(proposalId)),
    successMessage: "Proposal reopened as draft",
    onSuccess: saved => {
      setNeedsReopen(false);
      invalidate(saved.leadId);
    }
  });

  const saveMutation = useMutationFeedback({
    mutationFn: async ({ openSend }: { openSend: boolean }) => {
      const validUntilIso = validUntil != null ? formatDateOnly(validUntil) : undefined;
      const payload = {
        notes: notes.trim(),
        includeGst,
        validUntil: validUntilIso,
        clientSnapshot: {
          company: company.trim(),
          contact: contact.trim(),
          email: email.trim(),
          phone: phone.trim(),
          gst: gst.trim().toUpperCase()
        },
        packageLines: editableLinesToApiPayload(packageLines),
        addonLines: editableAddonLinesToApiPayload(addonLines)
      };

      if (isEdit && proposalId) {
        const saved = await updateProposal(proposalId, payload);
        return { saved, openSend };
      }

      if (linkMode === "lead" && selectedLeadId) {
        const saved = await createProposalForLead(selectedLeadId, payload);
        return { saved, openSend };
      }

      if (!payload.clientSnapshot.company) {
        throw new Error("Company name is required for standalone proposals");
      }
      const saved = await createProposal({ ...payload, leadId: null });
      return { saved, openSend };
    },
    successMessage: isEdit ? "Proposal updated" : "Proposal draft created",
    onSuccess: ({ saved, openSend }) => {
      invalidate(saved.leadId);
      if (openSend) {
        navigation.replace("SendProposal", {
          proposalId: saved.id,
          leadId: saved.leadId ?? initialLeadId ?? undefined
        });
        return;
      }
      navigation.replace("ProposalDetail", { proposalId: saved.id });
    }
  });

  const handleSave = useCallback(
    (openSend = false) => {
      if (!isEdit && !canCreateProposal) return;
      if (isEdit && !canUpdateProposal) return;
      if (needsReopen) {
        Alert.alert("Reopen required", "Reopen this proposal as draft before editing.");
        return;
      }
      if (linkMode === "standalone" && !company.trim()) {
        Alert.alert("Validation", "Company name is required.");
        return;
      }
      if (!isEdit && linkMode === "lead" && !selectedLeadId) {
        Alert.alert("Validation", "Select a lead to link this proposal.");
        return;
      }
      if (openSend && !hasEditableProposalPackageContent(packageLines)) {
        toast.error(PROPOSAL_PACKAGES_REQUIRED_MESSAGE);
        return;
      }
      saveMutation.mutate({ openSend });
    },
    [
      canCreateProposal,
      canUpdateProposal,
      company,
      isEdit,
      linkMode,
      needsReopen,
      packageLines,
      saveMutation,
      selectedLeadId,
      toast
    ]
  );

  if (isEdit && loadingExisting) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  if ((isEdit && !canUpdateProposal) || (!isEdit && !canCreateProposal)) {
    return (
      <ScreenLayout>
        <ScreenHeader title="Proposal" subtitle="No permission" />
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout variant="content">
      <KeyboardAwareScrollView
        contentContainerStyle={[styles.content, { paddingBottom: scrollBottomPadding }]}
      >
        <ScreenHeader
          title={isEdit ? "Edit proposal" : "New proposal"}
          subtitle="Packages, add-ons, pricing, and client details"
          icon="document-text-outline"
        />

        <AppCard style={styles.liveTotalCard}>
          <Text style={styles.liveTotalLabel}>Estimated total</Text>
          <Text style={styles.liveTotalValue}>{formatInr(totals.total)}</Text>
          <ProposalTotalsCard
            subtotal={totals.subtotal}
            tax={totals.tax}
            total={totals.total}
            includeGst={includeGst}
            compact
          />
        </AppCard>

        {needsReopen ? (
          <AppCard style={styles.reopenCard}>
            <Text style={styles.reopenTitle}>Reopen to edit</Text>
            <Text style={styles.reopenText}>
              This proposal is {existing?.status}. Reopen it as a draft to change packages,
              add-ons, or client details, then send again.
            </Text>
            <AppButton
              label="Reopen as draft"
              onPress={() => reopenMutation.mutate(undefined)}
              loading={reopenMutation.isPending}
            />
          </AppCard>
        ) : null}

        {!isEdit ? (
          <AppCard>
            <Text style={styles.sectionLabel}>Link to lead</Text>
            <View style={styles.modeRow}>
              <ModeChip
                label="Standalone"
                active={linkMode === "standalone"}
                onPress={() => {
                  setLinkMode("standalone");
                  setSelectedLead(null);
                }}
              />
              <ModeChip
                label="Link lead"
                active={linkMode === "lead"}
                onPress={() => setLinkMode("lead")}
              />
            </View>
            {linkMode === "lead" ? (
              <LeadSearchPicker selectedLead={selectedLead} onSelectLead={setSelectedLead} />
            ) : null}
          </AppCard>
        ) : null}

        {isEdit && existing?.leadId ? (
          <AppCard>
            <Text style={styles.sectionLabel}>Linked lead</Text>
            <Text style={styles.linkedLeadName}>
              {existing.leadCompanyName || "Lead in pipeline"}
            </Text>
          </AppCard>
        ) : null}

        <AppCard>
          <Text style={styles.sectionLabel}>Client snapshot</Text>
          <AppTextInput label="Company *" value={company} onChangeText={setCompany} editable={!needsReopen && (linkMode !== "lead" || isEdit || !selectedLead)} />
          <AppTextInput label="Contact" value={contact} onChangeText={setContact} editable={!needsReopen} />
          <AppTextInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            editable={!needsReopen}
          />
          <AppTextInput
            label="Phone"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            editable={!needsReopen}
          />
          <AppTextInput label="GSTIN" value={gst} onChangeText={setGst} autoCapitalize="characters" editable={!needsReopen} />
          <AppTextInput label="Notes" value={notes} onChangeText={setNotes} multiline editable={!needsReopen} />
          <AppDatePicker
            label="Proposal link valid until"
            value={validUntil}
            onChange={setValidUntil}
            minimumDate={parseValidUntilDate(minValidUntilIsoDate()) ?? undefined}
            readOnly={needsReopen}
          />
          <Text style={styles.validityHint}>
            Default validity is {linkValidityDays} days from today.
          </Text>
          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Include GST (18%)</Text>
            <Switch value={includeGst} onValueChange={setIncludeGst} disabled={needsReopen} />
          </View>
        </AppCard>

        <AppCard>
          <ProposalPackageLinesEditor
            value={packageLines}
            onChange={setPackageLines}
            includeGst={includeGst}
            addonLines={addonLines}
            disabled={needsReopen}
          />
        </AppCard>

        <AppCard>
          <ProposalAddonsEditor
            value={addonLines}
            onChange={setAddonLines}
            disabled={needsReopen}
          />
        </AppCard>

        {!needsReopen ? (
          <View style={styles.actions}>
            <AppButton
              label={saveMutation.isPending ? "Saving..." : "Save draft"}
              onPress={() => handleSave(false)}
              loading={saveMutation.isPending}
            />
            <AppButton
              label="Save & send"
              variant="outline"
              onPress={() => handleSave(true)}
              loading={saveMutation.isPending}
            />
          </View>
        ) : null}
      </KeyboardAwareScrollView>
    </ScreenLayout>
  );
};

function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function ModeChip({
  label,
  active,
  onPress
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable style={[styles.modeChip, active && styles.modeChipActive]} onPress={onPress}>
      <Text style={[styles.modeChipText, active && styles.modeChipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing(3),
    gap: theme.spacing(3)
  },
  reopenCard: {
    backgroundColor: "#fef3c7",
    gap: theme.spacing(2)
  },
  reopenTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#92400e"
  },
  reopenText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    lineHeight: 20
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(2)
  },
  modeRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: theme.spacing(2)
  },
  modeChip: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center"
  },
  modeChipActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight
  },
  modeChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.textSecondary
  },
  modeChipTextActive: {
    color: theme.colors.primaryDark
  },
  linkedLeadName: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.text
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: theme.spacing(2)
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.text
  },
  validityHint: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing(1)
  },
  liveTotalCard: {
    gap: theme.spacing(2),
    backgroundColor: theme.colors.primaryLight,
    borderColor: theme.colors.primary
  },
  liveTotalLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.primaryDark,
    textTransform: "uppercase",
    letterSpacing: 0.4
  },
  liveTotalValue: {
    fontSize: 24,
    fontWeight: "800",
    color: theme.colors.primaryDark
  },
  actions: {
    gap: theme.spacing(2)
  }
});
