import React, { useState } from "react";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { createClient } from "@api/clientsApi";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { useAppToast } from "@hooks/useAppToast";
import { AppButton } from "@components/ui/AppButton";
import { AppTextInput } from "@components/ui/AppTextInput";
import { KeyboardAwareScrollView } from "@components/ui/KeyboardAwareScrollView";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import type { RootStackParamList } from "@navigation/routes";

export const CreateClientScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const [companyName, setCompanyName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const toast = useAppToast();

  const mutation = useMutationFeedback({
    mutationFn: () =>
      createClient({
        companyName: companyName.trim(),
        contactPerson: contactPerson.trim() || undefined,
        email: email.trim() || undefined,
        phone: phone.trim() || undefined
      }),
    successMessage: "Client created",
    errorMessage: "Could not create client",
    onSuccess: client => {
      void queryClient.invalidateQueries({ queryKey: ["clients"] });
      navigation.replace("ClientDetail", { clientId: client.id });
    }
  });

  return (
    <ScreenLayout variant="content">
      <KeyboardAwareScrollView contentContainerStyle={{ padding: 16 }}>
        <AppTextInput label="Company name *" value={companyName} onChangeText={setCompanyName} />
        <AppTextInput label="Contact person" value={contactPerson} onChangeText={setContactPerson} />
        <AppTextInput label="Email" value={email} onChangeText={setEmail} />
        <AppTextInput label="Phone" value={phone} onChangeText={setPhone} />
        <AppButton
          label="Create client"
          onPress={() => {
            if (!companyName.trim()) {
              toast.error("Company name is required");
              return;
            }
            mutation.mutate(undefined);
          }}
          loading={mutation.isPending}
        />
      </KeyboardAwareScrollView>
    </ScreenLayout>
  );
};
