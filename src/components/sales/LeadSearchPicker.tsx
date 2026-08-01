import React, { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { listSalesLeads } from "@api/salesApi";
import { AppTextInput } from "@components/ui/AppTextInput";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { STAGE_LABELS } from "@config/salesSpanco";
import { theme } from "@theme/theme";
import type { SalesLead } from "@types/domain";

interface LeadSearchPickerProps {
  selectedLead: SalesLead | null;
  onSelectLead: (lead: SalesLead | null) => void;
}

export const LeadSearchPicker: React.FC<LeadSearchPickerProps> = ({
  selectedLead,
  onSelectLead
}) => {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["sales-leads-picker", debouncedSearch],
    queryFn: () =>
      listSalesLeads({
        query: debouncedSearch || undefined,
        page: 1,
        limit: 30,
        listTab: "leads"
      }),
    enabled: debouncedSearch.length > 0
  });

  const leadOptions = useMemo(() => {
    const items = data?.leads ?? [];
    if (selectedLead && !items.some(lead => lead.id === selectedLead.id)) {
      return [selectedLead, ...items].slice(0, 30);
    }
    return items.slice(0, 30);
  }, [data?.leads, selectedLead]);

  const showResults = debouncedSearch.length > 0;

  return (
    <View style={styles.wrap}>
      <AppTextInput
        label="Search leads"
        value={search}
        onChangeText={setSearch}
        placeholder="Company, contact, phone, email…"
        autoCapitalize="none"
        autoCorrect={false}
      />

      {selectedLead ? (
        <View style={styles.selectedChip}>
          <Ionicons name="checkmark-circle" size={18} color={theme.colors.primary} />
          <View style={styles.selectedChipText}>
            <Text style={styles.selectedTitle} numberOfLines={1}>
              {selectedLead.companyName}
            </Text>
            <Text style={styles.selectedMeta} numberOfLines={1}>
              {[selectedLead.contactName, STAGE_LABELS[selectedLead.stage]].filter(Boolean).join(" · ")}
            </Text>
          </View>
          <Pressable
            onPress={() => onSelectLead(null)}
            hitSlop={8}
            accessibilityLabel="Clear selected lead"
          >
            <Ionicons name="close-circle" size={20} color={theme.colors.textSecondary} />
          </Pressable>
        </View>
      ) : null}

      {!showResults ? (
        <Text style={styles.hint}>Start typing to find an open lead.</Text>
      ) : isLoading || isFetching ? (
        <LoadingSpinner />
      ) : leadOptions.length === 0 ? (
        <Text style={styles.hint}>No open leads match your search.</Text>
      ) : (
        <View style={styles.list}>
          {leadOptions.map(lead => {
            const active = selectedLead?.id === lead.id;
            return (
              <Pressable
                key={lead.id}
                style={[styles.option, active && styles.optionActive]}
                onPress={() => onSelectLead(lead)}
              >
                <Text style={styles.optionTitle} numberOfLines={1}>
                  {lead.companyName}
                </Text>
                <Text style={styles.optionMeta} numberOfLines={1}>
                  {[lead.contactName, lead.phone, STAGE_LABELS[lead.stage]].filter(Boolean).join(" · ")}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <Text style={styles.footerHint}>
        Proposals can be created at any SPANCO stage — no stage change when you add a proposal.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    gap: theme.spacing(2)
  },
  hint: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18
  },
  footerHint: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    lineHeight: 16
  },
  selectedChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(2),
    padding: theme.spacing(2),
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight
  },
  selectedChipText: {
    flex: 1,
    minWidth: 0
  },
  selectedTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.primaryDark
  },
  selectedMeta: {
    marginTop: 2,
    fontSize: 12,
    color: theme.colors.textSecondary
  },
  list: {
    maxHeight: 220,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background,
    overflow: "hidden"
  },
  option: {
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2.5),
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border
  },
  optionActive: {
    backgroundColor: theme.colors.primaryLight
  },
  optionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.text
  },
  optionMeta: {
    marginTop: 2,
    fontSize: 12,
    color: theme.colors.textSecondary
  }
});
