import React, { useState } from "react";
import { Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { createClient } from "@api/clientsApi";
import { getApiErrorMessage } from "@api/client";
import { AppButton } from "@components/ui/AppButton";
import { AppTextInput } from "@components/ui/AppTextInput";
import { KeyboardAwareScrollView } from "@components/ui/KeyboardAwareScrollView";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import type { RootStackParamList } from "@navigation/routes";

export const CreateClientScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const { insets } = useLayoutInsets();
  const [companyName, setCompanyName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const mutation = useMutation({
    mutationFn: () =>
      createClient({
        companyName: companyName.trim(),
        contactPerson: contactPerson.trim() || undefined,
        email: email.trim() || undefined,
        phone: phone.trim() || undefined
      }),
    onSuccess: client => {
      void queryClient.invalidateQueries({ queryKey: ["clients"] });
      navigation.replace("ClientDetail", { clientId: client.id });
    },
    onError: (error: unknown) => {
      Alert.alert("Create failed", getApiErrorMessage(error, "Could not create client"));
    }
  });

  return (
    <ScreenLayout variant="content">
      <KeyboardAwareScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24 }}>
        <AppTextInput label="Company name *" value={companyName} onChangeText={setCompanyName} />
        <AppTextInput label="Contact person" value={contactPerson} onChangeText={setContactPerson} />
        <AppTextInput label="Email" value={email} onChangeText={setEmail} />
        <AppTextInput label="Phone" value={phone} onChangeText={setPhone} />
        <AppButton
          label="Create client"
          onPress={() => {
            if (!companyName.trim()) {
              Alert.alert("Validation", "Company name is required.");
              return;
            }
            mutation.mutate();
          }}
          loading={mutation.isPending}
        />
      </KeyboardAwareScrollView>
    </ScreenLayout>
  );
};
