import React, { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { AppTextInput } from "@components/ui/AppTextInput";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { LeadStagePicker } from "@components/sales/LeadStagePicker";
import { LeadTypePicker } from "@components/sales/LeadTypePicker";
import { AssigneePicker } from "@components/sales/AssigneePicker";
import { ClientPicker, type ClientLinkMode } from "@components/sales/ClientPicker";
import { createClient } from "@api/clientsApi";
import { createLead } from "@api/salesApi";
import { DEFAULT_LEAD_TYPE } from "@config/salesLeadTypes";
import { getApiErrorMessage } from "@api/client";
import type { RootStackParamList } from "@navigation/routes";
import type { LeadType, SpancoStage } from "@types/domain";
import { theme } from "@theme/theme";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import { KeyboardAwareScrollView } from "@components/ui/KeyboardAwareScrollView";
import { ScreenLayout } from "@components/ui/ScreenLayout";

export const CreateLeadScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const { insets } = useLayoutInsets();

  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [location, setLocation] = useState("");
  const [productPitch, setProductPitch] = useState("");
  const [notes, setNotes] = useState("");
  const [stage, setStage] = useState<SpancoStage>("SUSPECT");
  const [leadType, setLeadType] = useState<LeadType>(DEFAULT_LEAD_TYPE);
  const [assignedUserIds, setAssignedUserIds] = useState<string[]>([]);
  const [clientMode, setClientMode] = useState<ClientLinkMode>("none");
  const [linkedClientId, setLinkedClientId] = useState<string | null>(null);
  const [newClientName, setNewClientName] = useState("");

  const createMutation = useMutation({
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
        location: location.trim() || undefined,
        productPitch: productPitch.trim() || undefined,
        notes: notes.trim() || undefined,
        leadType,
        stage,
        assignedUserIds: assignedUserIds.length > 0 ? assignedUserIds : undefined,
        linkedClientId: clientMode === "link" ? clientId : clientMode === "create" ? clientId : undefined
      });
    },
    onSuccess: lead => {
      void queryClient.invalidateQueries({ queryKey: ["sales-leads"] });
      navigation.replace("LeadDetail", { leadId: lead.id });
    },
    onError: (error: unknown) => {
      const message = getApiErrorMessage(error, "Could not create lead");
      Alert.alert("Create lead failed", message);
    }
  });

  const handleSubmit = () => {
    if (!companyName.trim()) {
      Alert.alert("Validation", "Company name is required.");
      return;
    }
    if (!phone.trim()) {
      Alert.alert("Validation", "Phone is required.");
      return;
    }
    createMutation.mutate();
  };

  return (
    <ScreenLayout variant="content">
      <KeyboardAwareScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      >
      <AppCard style={styles.introCard}>
        <View style={styles.introRow}>
          <View style={styles.introIcon}>
            <Ionicons name="add-circle" size={28} color={theme.colors.primary} />
          </View>
          <View style={styles.introText}>
            <Text style={styles.introTitle}>Add a new lead</Text>
            <Text style={styles.introSubtitle}>
              Company and phone are required. You can log follow-ups right after creating.
            </Text>
          </View>
        </View>
      </AppCard>

      <Text style={styles.sectionTitle}>Company</Text>
      <AppCard>
        <AppTextInput label="Company name *" value={companyName} onChangeText={setCompanyName} />
        <AppTextInput label="Contact name" value={contactName} onChangeText={setContactName} />
        <AppTextInput label="Location" value={location} onChangeText={setLocation} />
      </AppCard>

      <Text style={styles.sectionTitle}>Contact</Text>
      <AppCard>
        <AppTextInput
          label="Phone *"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
        <AppTextInput
          label="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
      </AppCard>

      <Text style={styles.sectionTitle}>Pipeline</Text>
      <AppCard>
        <AssigneePicker selectedIds={assignedUserIds} onChange={setAssignedUserIds} />
        <ClientPicker
          mode={clientMode}
          onModeChange={setClientMode}
          linkedClientId={linkedClientId}
          onLinkedClientChange={setLinkedClientId}
          createCompanyName={newClientName}
          onCreateCompanyNameChange={setNewClientName}
        />
        <LeadTypePicker value={leadType} onSelect={setLeadType} />
        <LeadStagePicker value={stage} onSelect={setStage} />
        <AppTextInput
          label="Product pitch"
          value={productPitch}
          onChangeText={setProductPitch}
          multiline
        />
        <AppTextInput label="Notes" value={notes} onChangeText={setNotes} multiline />
      </AppCard>

      <View style={styles.actions}>
        <AppButton
          label={createMutation.isPending ? "Creating lead..." : "Create lead"}
          onPress={handleSubmit}
          loading={createMutation.isPending}
        />
      </View>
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
    padding: theme.spacing(3),
    paddingBottom: theme.spacing(8)
  },
  introCard: {
    marginBottom: theme.spacing(3),
    backgroundColor: "#FAFFFE",
    borderColor: theme.colors.primaryLight
  },
  introRow: {
    flexDirection: "row",
    gap: theme.spacing(3),
    alignItems: "center"
  },
  introIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.primaryLight,
    alignItems: "center",
    justifyContent: "center"
  },
  introText: {
    flex: 1
  },
  introTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: theme.colors.text
  },
  introSubtitle: {
    marginTop: 4,
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: theme.spacing(2),
    marginLeft: theme.spacing(1)
  },
  actions: {
    marginTop: theme.spacing(2)
  }
});
