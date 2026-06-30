import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { formatProposalInr, listProposals } from "@api/proposalsApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";
import { FloatingActionButton } from "@components/ui/FloatingActionButton";
import { EmptyState } from "@components/ui/EmptyState";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { usePermissions } from "@hooks/usePermissions";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import type { RootStackParamList } from "@navigation/routes";
import { theme } from "@theme/theme";

type FilterMode = "all" | "standalone";

export const ProposalsListScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { canViewProposals, canCreateProposal } = usePermissions();
  const { fabBottom } = useLayoutInsets();
  const [filter, setFilter] = useState<FilterMode>("all");

  const { data, isLoading, isRefetching, isError, refetch } = useQuery({
    queryKey: ["sales-proposals", filter],
    queryFn: () =>
      listProposals(filter === "standalone" ? { standalone: true } : undefined),
    enabled: canViewProposals
  });

  const items = useMemo(
    () =>
      (data ?? []).map(p => ({
        id: p.id,
        title: `v${p.version} · ${p.clientSnapshot.company || "Proposal"}`,
        subtitle: p.leadCompanyName || (p.leadId ? "Linked lead" : "Standalone"),
        meta: `${p.status} · ${formatProposalInr(p.total)}${
          (p.addonLines?.length ?? 0) > 0
            ? ` · ${p.addonLines.length} add-on${p.addonLines.length === 1 ? "" : "s"}`
            : ""
        }`
      })),
    [data]
  );

  if (!canViewProposals) {
    return (
      <ScreenLayout>
        <EmptyState title="No access" message="You need sales.proposals.view permission." />
      </ScreenLayout>
    );
  }

  return (
    <>
      <EntityListScreen
        title="Proposals"
        subtitle="Create, send, and track client proposals"
        icon="document-text-outline"
        items={items}
        isLoading={isLoading}
        isRefetching={isRefetching}
        isError={isError}
        errorMessage="Could not load proposals."
        onRetry={() => void refetch()}
        onRefresh={() => void refetch()}
        onPressItem={id => navigation.navigate("ProposalDetail", { proposalId: id })}
        hasFab={canCreateProposal}
        headerExtra={
          <View style={styles.chips}>
            <FilterChip
              label="All proposals"
              active={filter === "all"}
              onPress={() => setFilter("all")}
            />
            <FilterChip
              label="Standalone"
              active={filter === "standalone"}
              onPress={() => setFilter("standalone")}
            />
          </View>
        }
      />
      {canCreateProposal ? (
        <FloatingActionButton
          label="New proposal"
          icon="add"
          bottom={fabBottom}
          onPress={() => navigation.navigate("CreateEditProposal", {})}
        />
      ) : null}
    </>
  );
};

function FilterChip({
  label,
  active,
  onPress
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={[styles.chip, active && styles.chipActive]}
      onPress={onPress}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: theme.spacing(3),
    paddingTop: theme.spacing(2)
  },
  chip: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: theme.colors.surface
  },
  chipActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight
  },
  chipText: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary
  },
  chipTextActive: {
    color: theme.colors.primaryDark
  }
});
