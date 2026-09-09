import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { getSalesClientPicker } from "@api/salesApi";
import { AppTextInput } from "@components/ui/AppTextInput";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { theme } from "@theme/theme";

export type ClientLinkMode = "none" | "link";

interface ClientPickerProps {
  mode: ClientLinkMode;
  onModeChange: (mode: ClientLinkMode) => void;
  linkedClientId: string | null;
  onLinkedClientChange: (id: string | null) => void;
  embedded?: boolean;
}

/**
 * Optional link to an existing client. New clients are created at Order-Won, not on lead create.
 */
export const ClientPicker: React.FC<ClientPickerProps> = ({
  mode,
  onModeChange,
  linkedClientId,
  onLinkedClientChange,
  embedded = false
}) => {
  const [search, setSearch] = useState("");

  const { data: clients = [], isLoading } = useQuery({
    queryKey: ["sales-client-picker"],
    queryFn: getSalesClientPicker,
    enabled: mode === "link"
  });

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return clients
      .filter(client => client.companyName.toLowerCase().includes(q))
      .slice(0, 25);
  }, [clients, search]);

  const selectedClient = useMemo(
    () => clients.find(client => client.id === linkedClientId) ?? null,
    [clients, linkedClientId]
  );

  return (
    <View style={[styles.wrap, embedded && styles.wrapEmbedded]}>
      <Text style={styles.label}>Client link</Text>
      <Text style={styles.help}>
        Optional. New clients are created when the lead reaches Order-Won — not when you add the lead.
      </Text>
      <View style={styles.modeRow}>
        {(["none", "link"] as ClientLinkMode[]).map(option => (
          <Pressable
            key={option}
            onPress={() => {
              onModeChange(option);
              if (option === "none") onLinkedClientChange(null);
            }}
            style={[styles.modeChip, mode === option && styles.modeChipActive]}
          >
            <Text style={[styles.modeText, mode === option && styles.modeTextActive]}>
              {option === "none" ? "None" : "Link existing"}
            </Text>
          </Pressable>
        ))}
      </View>
      {mode === "link" ? (
        <View style={styles.linkSection}>
          <AppTextInput
            label="Search clients"
            value={search}
            onChangeText={setSearch}
            placeholder="Type company name…"
            autoCapitalize="words"
            autoCorrect={false}
          />

          {selectedClient ? (
            <View style={styles.selectedChip}>
              <Text style={styles.selectedTitle} numberOfLines={1}>
                {selectedClient.companyName}
              </Text>
              <Pressable onPress={() => onLinkedClientChange(null)} hitSlop={8}>
                <Text style={styles.clearText}>Clear</Text>
              </Pressable>
            </View>
          ) : null}

          {search.trim().length === 0 ? (
            <Text style={styles.hint}>Start typing to search clients.</Text>
          ) : isLoading ? (
            <LoadingSpinner />
          ) : filteredClients.length === 0 ? (
            <Text style={styles.hint}>No clients match your search.</Text>
          ) : (
            <View style={styles.clientList}>
              {filteredClients.map(client => {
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
          )}
        </View>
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
    marginBottom: theme.spacing(1)
  },
  help: {
    fontSize: 12,
    lineHeight: 16,
    color: theme.colors.textSecondary,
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
  linkSection: {
    gap: theme.spacing(2)
  },
  hint: {
    fontSize: 13,
    color: theme.colors.textSecondary
  },
  selectedChip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing(2),
    padding: theme.spacing(2),
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight
  },
  selectedTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.primaryDark
  },
  clearText: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.colors.primary
  },
  clientList: {
    maxHeight: 200,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: "hidden"
  },
  clientRow: {
    paddingVertical: theme.spacing(2.5),
    paddingHorizontal: theme.spacing(3),
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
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
