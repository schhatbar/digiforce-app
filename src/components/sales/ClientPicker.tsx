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
  embedded?: boolean;
}

export const ClientPicker: React.FC<ClientPickerProps> = ({
  mode,
  onModeChange,
  linkedClientId,
  onLinkedClientChange,
  createCompanyName,
  onCreateCompanyNameChange,
  embedded = false
}) => {
  const { data: clients = [] } = useQuery({
    queryKey: ["sales-client-picker"],
    queryFn: getSalesClientPicker,
    enabled: mode === "link"
  });

  return (
    <View style={[styles.wrap, embedded && styles.wrapEmbedded]}>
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
        <View style={styles.clientList}>
          {clients.map(client => {
            const selected = linkedClientId === client.id;
            return (
              <Pressable
                key={client.id}
                onPress={() => onLinkedClientChange(client.id)}
                style={[styles.clientRow, selected && styles.clientRowSelected]}
              >
                <Text style={[styles.clientName, selected && styles.clientNameSelected]}>
                  {client.companyName}
                </Text>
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
          stacked
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    marginBottom: theme.spacing(2)
  },
  wrapEmbedded: {
    marginBottom: 0
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: theme.colors.text,
    marginBottom: theme.spacing(2)
  },
  modeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2)
  },
  modeChip: {
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2),
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface
  },
  modeChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary
  },
  modeText: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.textSecondary
  },
  modeTextActive: {
    color: "#fff"
  },
  clientList: {
    gap: theme.spacing(2)
  },
  clientRow: {
    paddingVertical: theme.spacing(2.5),
    paddingHorizontal: theme.spacing(3),
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface
  },
  clientRowSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight
  },
  clientName: {
    fontSize: 15,
    color: theme.colors.text
  },
  clientNameSelected: {
    fontWeight: "700",
    color: theme.colors.primaryDark
  }
});
