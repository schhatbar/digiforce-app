import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { getSalesClientPicker } from "@api/salesApi";
import { AppTextInput } from "@components/ui/AppTextInput";
import { theme } from "@theme/theme";

export type ClientLinkMode = "none" | "link" | "create";

interface ClientPickerProps {
  mode: ClientLinkMode;
  onModeChange: (mode: ClientLinkMode) => void;
  linkedClientId: string | null;
  onLinkedClientChange: (id: string | null) => void;
  createCompanyName: string;
  onCreateCompanyNameChange: (value: string) => void;
}

export const ClientPicker: React.FC<ClientPickerProps> = ({
  mode,
  onModeChange,
  linkedClientId,
  onLinkedClientChange,
  createCompanyName,
  onCreateCompanyNameChange
}) => {
  const { data: clients = [] } = useQuery({
    queryKey: ["sales-client-picker"],
    queryFn: getSalesClientPicker,
    enabled: mode === "link"
  });

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Client link</Text>
      <View style={styles.modeRow}>
        {(["none", "link", "create"] as ClientLinkMode[]).map(option => (
          <Pressable
            key={option}
            onPress={() => onModeChange(option)}
            style={[styles.modeChip, mode === option && styles.modeChipActive]}
          >
            <Text style={[styles.modeText, mode === option && styles.modeTextActive]}>
              {option === "none" ? "None" : option === "link" ? "Link existing" : "Create minimal"}
            </Text>
          </Pressable>
        ))}
      </View>
      {mode === "link" ? (
        <View>
          {clients.map(client => {
            const selected = linkedClientId === client.id;
            return (
              <Pressable
                key={client.id}
                onPress={() => onLinkedClientChange(client.id)}
                style={[styles.clientRow, selected && styles.clientRowSelected]}
              >
                <Text style={styles.clientName}>{client.companyName}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {mode === "create" ? (
        <AppTextInput
          label="New client company name"
          value={createCompanyName}
          onChangeText={onCreateCompanyNameChange}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    marginBottom: theme.spacing(2)
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.text,
    marginBottom: theme.spacing(1)
  },
  modeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing(1),
    marginBottom: theme.spacing(2)
  },
  modeChip: {
    paddingHorizontal: theme.spacing(2),
    paddingVertical: theme.spacing(1),
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  modeChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary
  },
  modeText: {
    fontSize: 13,
    color: theme.colors.text
  },
  modeTextActive: {
    color: "#fff",
    fontWeight: "600"
  },
  clientRow: {
    padding: theme.spacing(2),
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing(1)
  },
  clientRowSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: `${theme.colors.primary}10`
  },
  clientName: {
    fontSize: 15,
    color: theme.colors.text
  }
});
