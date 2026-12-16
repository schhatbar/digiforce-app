import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { listQuotations, type QuotationStatus } from "@api/quotationsApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";
import { FloatingActionButton } from "@components/ui/FloatingActionButton";
import { SelectChip } from "@components/ui/SelectChip";
import { useDebouncedValue } from "@hooks/useDebouncedValue";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import { formatDocDate, formatMoney } from "@utils/salesDocFormat";
import { theme } from "@theme/theme";

const STATUSES: Array<{ id: "all" | QuotationStatus; label: string }> = [
  { id: "all", label: "All" },
  { id: "draft", label: "Draft" },
  { id: "sent", label: "Sent" },
  { id: "accepted", label: "Accepted" },
  { id: "rejected", label: "Turned down" },
  { id: "expired", label: "Expired" }
];

export const QuotationsListScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { canCreateQuotation } = usePermissions();
  const { fabBottom } = useLayoutInsets();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | QuotationStatus>("all");
  const q = useDebouncedValue(search.trim(), 300);

  const { data, isLoading, isRefetching, isError, refetch } = useQuery({
    queryKey: ["quotations", "list", q, status],
    queryFn: () => listQuotations({ q: q || undefined, status: status === "all" ? undefined : status })
  });

  const items = useMemo(
    () =>
      (data?.quotations ?? []).map(row => ({
        id: row.id,
        title: `${row.number} · ${row.customerName}`,
        subtitle: [formatDocDate(row.issueDate), `${row.lineCount} item${row.lineCount === 1 ? "" : "s"}`, row.orderId ? "made into an order" : null]
          .filter(Boolean)
          .join(" · "),
        meta: formatMoney(row.total),
        status: row.superseded ? "Older version" : row.statusLabel
      })),
    [data]
  );

  return (
    <>
      <EntityListScreen
        title="Quotations"
        subtitle="Prices quoted to customers and their answers"
        icon="document-attach-outline"
        items={items}
        isLoading={isLoading}
        isRefetching={isRefetching}
        isError={isError}
        errorMessage="Could not load quotations."
        onRefresh={() => void refetch()}
        onPressItem={id => navigation.navigate("QuotationDetail", { quotationId: id })}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search number, customer or item"
        emptyTitle="No quotations"
        emptyMessage={q || status !== "all" ? "Nothing matches." : "Make one from a lead or with the button below."}
        hasFab={canCreateQuotation}
        headerExtra={
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow} contentContainerStyle={styles.chips}>
            {STATUSES.map(s => (
              <SelectChip
                key={s.id}
                label={s.label}
                selected={status === s.id}
                badge={s.id === "all" ? undefined : data?.counts?.[s.id]?.count || undefined}
                onPress={() => setStatus(s.id)}
              />
            ))}
          </ScrollView>
        }
      />
      {canCreateQuotation ? (
        <FloatingActionButton
          label="New quotation"
          icon="add"
          bottom={fabBottom}
          onPress={() => navigation.navigate("CreateQuotation", {})}
        />
      ) : null}
    </>
  );
};

const styles = StyleSheet.create({
  chipRow: { flexGrow: 0 },
  chips: {
    alignItems: "center",
    gap: theme.spacing(1.5),
    paddingHorizontal: theme.spacing(3),
    paddingBottom: theme.spacing(2)
  }
});
