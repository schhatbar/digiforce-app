import React, { useMemo, useState } from "react";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { formatProposalInr, listProposals } from "@api/proposalsApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";
import { FilterSelectField } from "@components/ui/FilterSelectField";
import { ListFilterButton } from "@components/ui/ListFilterButton";
import { ListFilterSheet } from "@components/ui/ListFilterSheet";
import { FloatingActionButton } from "@components/ui/FloatingActionButton";
import { EmptyState } from "@components/ui/EmptyState";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { usePermissions } from "@hooks/usePermissions";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import type { RootStackParamList } from "@navigation/routes";

type FilterMode = "all" | "standalone";

const PROPOSAL_FILTERS = [{ id: "standalone", label: "Standalone" }];

export const ProposalsListScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { canViewProposals, canCreateProposal } = usePermissions();
  const { fabBottom } = useLayoutInsets();
  const [filter, setFilter] = useState<FilterMode>("all");
  const [draftFilter, setDraftFilter] = useState<FilterMode>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);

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
        headerRight={
          <ListFilterButton
            activeCount={filter === "standalone" ? 1 : 0}
            onPress={() => {
              setDraftFilter(filter);
              setFiltersOpen(true);
            }}
          />
        }
        headerExtra={
          <ListFilterSheet
            visible={filtersOpen}
            title="Filter proposals"
            onClose={() => setFiltersOpen(false)}
            onApply={() => {
              setFilter(draftFilter);
              setFiltersOpen(false);
            }}
            onClear={() => setDraftFilter("all")}
          >
            <FilterSelectField
              label="Proposals"
              allLabel="All proposals"
              options={PROPOSAL_FILTERS}
              value={draftFilter === "all" ? null : draftFilter}
              onChange={id => setDraftFilter(id === "standalone" ? "standalone" : "all")}
            />
          </ListFilterSheet>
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

