import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { AppTextInput } from "@components/ui/AppTextInput";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { FormSection } from "@components/ui/FormSection";
import { formFieldStyles } from "@components/ui/FormFieldStack";
import { LeadStagePicker } from "@components/sales/LeadStagePicker";
import { AssigneePicker } from "@components/sales/AssigneePicker";
import { ClientPicker, type ClientLinkMode } from "@components/sales/ClientPicker";
import {
  LeadActivityFieldsForm,
  type LeadActivityFieldsValue
} from "@components/sales/LeadActivityFieldsForm";
import { BookingBlockedBanner } from "@components/sales/BookingBlockedBanner";
import { normalizeBookingStatus } from "@utils/bookingStatusUtils";
import { createClient } from "@api/clientsApi";
import { createLead, getBookingStatus } from "@api/salesApi";
import { LEAD_TYPES, DEFAULT_LEAD_TYPE } from "@config/salesLeadTypes";
import { MODULE_PALETTE } from "@config/dashboardPalette";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { useAppToast } from "@hooks/useAppToast";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import type { LeadType, SpancoStage } from "@types/domain";
import { validateMeetingActivityFields } from "@utils/leadActivityValidation";
import { theme } from "@theme/theme";
import { KeyboardAwareScrollView } from "@components/ui/KeyboardAwareScrollView";
import { ScreenLayout } from "@components/ui/ScreenLayout";

const palette = MODULE_PALETTE.sales;

export const CreateLeadScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const { canManageLeads } = usePermissions();

  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [stage, setStage] = useState<SpancoStage>("SUSPECT");
  const [leadType, setLeadType] = useState<LeadType>(DEFAULT_LEAD_TYPE);
  const [assignedUserIds, setAssignedUserIds] = useState<string[]>([]);
  const [clientMode, setClientMode] = useState<ClientLinkMode>("none");
  const [linkedClientId, setLinkedClientId] = useState<string | null>(null);
  const [newClientName, setNewClientName] = useState("");
  const [activityFields, setActivityFields] = useState<LeadActivityFieldsValue>({});

  const toast = useAppToast();

  const { data: bookingStatus } = useQuery({
    queryKey: ["sales-leads-booking-status"],
    queryFn: getBookingStatus,
    enabled: canManageLeads
  });

  const bookingBannerItems = useMemo(() => {
    if (!bookingStatus) return [];
    return normalizeBookingStatus(bookingStatus, new Map()).actionableItems;
  }, [bookingStatus]);

  const bookingBlocked = bookingBannerItems.length > 0;

  const activityPayload = useMemo(
    () => ({
      ...activityFields,
      location: activityFields.location?.trim() || undefined,
      state: activityFields.state?.trim() || undefined,
      country: activityFields.country?.trim() || undefined,
      notes: activityFields.notes,
      productPitch: activityFields.productPitch
    }),
    [activityFields]
  );

  const createMutation = useMutationFeedback({
    mutationFn: async () => {
      let clientId = linkedClientId ?? undefined;
      if (clientMode === "create" && newClientName.trim()) {
        const client = await createClient({
          companyName: newClientName.trim(),
          contactPerson: contactName.trim() || undefined,
          phone: phone.trim() || undefined,
          email: email.trim() || undefined
        });
        clientId = client.id;
      }
      return createLead({
        companyName: companyName.trim(),
        contactName: contactName.trim() || undefined,
        phone: phone.trim(),
        email: email.trim() || undefined,
        leadType,
        stage,
        assignedUserIds: assignedUserIds.length > 0 ? assignedUserIds : undefined,
        linkedClientId: clientMode === "link" ? clientId : clientMode === "create" ? clientId : undefined,
        ...activityPayload
      });
    },
    successMessage: "Lead created",
    errorMessage: "Could not create lead",
    onSuccess: lead => {
      void queryClient.invalidateQueries({ queryKey: ["sales-leads"] });
      void queryClient.invalidateQueries({ queryKey: ["sales-leads-booking-status"] });
      navigation.replace("LeadDetail", { leadId: lead.id });
    }
  });

  const handleSubmit = () => {
    if (bookingBlocked) {
      toast.error("Update overdue follow-up dates before creating a new lead.");
      return;
    }
    if (!companyName.trim()) {
      toast.error("Company name is required");
      return;
    }
    if (!phone.trim()) {
      toast.error("Phone is required");
      return;
    }
    if (leadType === "meeting" && !activityFields.meetingAt) {
      toast.error("Date of meeting is required for meeting leads");
      return;
    }
    if (leadType === "meeting") {
      const errors = validateMeetingActivityFields({
        companyWebsite: activityFields.companyWebsite,
        briefSummary: activityFields.briefSummary,
        requireBriefSummary: true
      });
      if (errors.companyWebsite || errors.briefSummary) {
        toast.error(errors.briefSummary || errors.companyWebsite || "Fix activity field errors");
        return;
      }
    }
    createMutation.mutate(undefined);
  };

  const activityTitle = leadType === "meeting" ? "Meeting details" : "Call details";

  return (
    <ScreenLayout variant="content">
      <KeyboardAwareScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {bookingBannerItems.length > 0 ? (
          <View style={styles.bannerWrap}>
            <BookingBlockedBanner
              items={bookingBannerItems}
              onOpenLead={leadId => navigation.navigate("LeadDetail", { leadId })}
            />
          </View>
        ) : null}

        <AppCard style={[styles.hero, { borderColor: `${palette.primary}33` }]}>
          <View style={styles.heroRow}>
            <View style={[styles.heroIcon, { backgroundColor: palette.light }]}>
              <Ionicons name="person-add" size={26} color={palette.primary} />
            </View>
            <View style={styles.heroText}>
              <Text style={styles.heroTitle}>New lead</Text>
              <Text style={styles.heroSubtitle}>
                Company and phone are required. Choose call or meeting to show the right fields.
              </Text>
            </View>
          </View>
        </AppCard>

        <FormSection
          title="Lead type"
          subtitle="Controls which activity fields appear below"
          icon="git-branch-outline"
          accentColor={palette.primary}
          stackFields={false}
        >
          <View style={styles.typeRow}>
            {LEAD_TYPES.map(type => {
              const active = leadType === type.code;
              return (
                <Pressable
                  key={type.code}
                  style={[
                    styles.typeChip,
                    active && { borderColor: palette.primary, backgroundColor: palette.light }
                  ]}
                  onPress={() => setLeadType(type.code)}
                >
                  <Ionicons
                    name={type.code === "call" ? "call-outline" : "people-outline"}
                    size={18}
                    color={active ? palette.primary : theme.colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.typeChipText,
                      active && { color: palette.dark, fontWeight: "700" }
                    ]}
                  >
                    {type.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </FormSection>

        <FormSection
          title="Company"
          subtitle="Who you are pursuing"
          icon="business-outline"
          accentColor={palette.primary}
        >
          <AppTextInput
            label="Company name *"
            value={companyName}
            onChangeText={setCompanyName}
            stacked
          />
          <AppTextInput
            label="Contact name"
            value={contactName}
            onChangeText={setContactName}
            stacked
          />
        </FormSection>

        <FormSection
          title="Contact"
          subtitle="How to reach them"
          icon="call-outline"
          accentColor={palette.dark}
        >
          <AppTextInput
            label="Phone *"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            stacked
          />
          <AppTextInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            stacked
          />
        </FormSection>

        <FormSection
          title="Pipeline"
          subtitle="Ownership, client link, and SPANCO stage"
          icon="funnel-outline"
          accentColor="#7C3AED"
        >
          <AssigneePicker
            selectedIds={assignedUserIds}
            onChange={setAssignedUserIds}
            embedded
          />
          <View style={formFieldStyles.divider} />
          <ClientPicker
            mode={clientMode}
            onModeChange={setClientMode}
            linkedClientId={linkedClientId}
            onLinkedClientChange={setLinkedClientId}
            createCompanyName={newClientName}
            onCreateCompanyNameChange={setNewClientName}
            embedded
          />
          <View style={formFieldStyles.divider} />
          <LeadStagePicker value={stage} onSelect={setStage} embedded />
        </FormSection>

        <FormSection
          title={activityTitle}
          subtitle={leadType === "meeting" ? "Meeting date is required" : "Optional call notes"}
          icon={leadType === "meeting" ? "calendar-outline" : "chatbubble-outline"}
          accentColor="#0D9488"
          stackFields={false}
        >
          <LeadActivityFieldsForm
            leadType={leadType}
            value={activityFields}
            onChange={patch => setActivityFields(prev => ({ ...prev, ...patch }))}
          />
        </FormSection>

        <AppCard style={styles.footer}>
          <AppButton
            label={createMutation.isPending ? "Creating lead..." : "Create lead"}
            onPress={handleSubmit}
            loading={createMutation.isPending}
            disabled={bookingBlocked}
          />
          <Text style={styles.footerHint}>
            Required: company name, phone
            {leadType === "meeting" ? ", meeting date" : ""}
          </Text>
        </AppCard>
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
    padding: theme.spacing(3)
  },
  bannerWrap: {
    marginBottom: theme.spacing(3)
  },
  hero: {
    marginBottom: theme.spacing(3),
    backgroundColor: "#FAFCFF",
    borderLeftWidth: 3,
    borderLeftColor: palette.primary
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(3)
  },
  heroIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center"
  },
  heroText: {
    flex: 1
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: theme.colors.text
  },
  heroSubtitle: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.textSecondary
  },
  typeRow: {
    flexDirection: "row",
    gap: theme.spacing(2)
  },
  typeChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing(2),
    paddingVertical: theme.spacing(3),
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface
  },
  typeChipText: {
    fontSize: 15,
    fontWeight: "600",
    color: theme.colors.textSecondary
  },
  footer: {
    marginBottom: theme.spacing(2),
    padding: theme.spacing(3),
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border
  },
  footerHint: {
    marginTop: theme.spacing(2),
    textAlign: "center",
    fontSize: 12,
    color: theme.colors.textSecondary,
    lineHeight: 16
  }
});
