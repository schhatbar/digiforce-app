import React, { useState } from "react";
import { StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { createClient } from "@api/clientsApi";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { useAppToast } from "@hooks/useAppToast";
import { usePermissions } from "@hooks/usePermissions";
import { AppButton } from "@components/ui/AppButton";
import { AppTextInput } from "@components/ui/AppTextInput";
import { FormSelectField } from "@components/ui/FormSelectField";
import { KeyboardAwareScrollView } from "@components/ui/KeyboardAwareScrollView";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { EmptyState } from "@components/ui/EmptyState";
import { CLIENT_STATUS_OPTIONS } from "@constants/clientStatus";
import type { RootStackParamList } from "@navigation/routes";
import { theme } from "@theme/theme";

export const CreateClientScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const { canCreateClients } = usePermissions();
  const [companyName, setCompanyName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  /** DigiForce quick create stays Draft until category/address are completed on web or later edit. */
  const [status, setStatus] = useState("Draft");
  const [fieldErrors, setFieldErrors] = useState<{ companyName?: string; status?: string }>({});

  const toast = useAppToast();

  const mutation = useMutationFeedback({
    mutationFn: () =>
      createClient({
        companyName: companyName.trim(),
        contactPerson: contactPerson.trim() || undefined,
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        status
      }),
    successMessage: "Client created",
    errorMessage: "Could not create client",
    onSuccess: client => {
      void queryClient.invalidateQueries({ queryKey: ["clients"] });
      navigation.replace("ClientDetail", { clientId: client.id });
    }
  });

  if (!canCreateClients) {
    return (
      <ScreenLayout>
        <EmptyState
          title="No access"
          message="You need clients.create permission to add clients."
        />
      </ScreenLayout>
    );
  }

  const onSubmit = () => {
    const next: { companyName?: string; status?: string } = {};
    if (!companyName.trim()) next.companyName = "Company name is required.";
    if (!status) next.status = "Status is required.";
    setFieldErrors(next);
    const first = Object.values(next)[0];
    if (first) {
      toast.error(first);
      return;
    }
    mutation.mutate(undefined);
  };

  return (
    <ScreenLayout variant="content">
      <KeyboardAwareScrollView contentContainerStyle={styles.content}>
        <ScreenHeader
          title="New client"
          subtitle="You will only see clients assigned to you or that you created (unless you have clients.viewAll)."
          icon="business-outline"
        />
        <AppTextInput
          label="Company name *"
          value={companyName}
          onChangeText={text => {
            setCompanyName(text);
            setFieldErrors(prev => ({ ...prev, companyName: undefined }));
          }}
          error={fieldErrors.companyName}
        />
        <AppTextInput label="Contact person" value={contactPerson} onChangeText={setContactPerson} />
        <AppTextInput label="Email" value={email} onChangeText={setEmail} />
        <AppTextInput label="Phone" value={phone} onChangeText={setPhone} />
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
          description="Use Draft for quick create from the app. Switch to Active after filling category and address (web or later edit)."
        />
        <AppButton label="Create client" onPress={onSubmit} loading={mutation.isPending} />
      </KeyboardAwareScrollView>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing(4)
  }
});
