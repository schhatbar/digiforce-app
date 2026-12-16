import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { listSalesOrders, type SalesOrderStatus } from "@api/salesOrdersApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";
import { SelectChip } from "@components/ui/SelectChip";
import { useDebouncedValue } from "@hooks/useDebouncedValue";
import type { RootStackParamList } from "@navigation/routes";
import { formatDocDate, formatMoney } from "@utils/salesDocFormat";
import { theme } from "@theme/theme";

type Filter = "open" | "late" | "all" | SalesOrderStatus;

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: "open", label: "To dispatch" },
  { id: "late", label: "Late" },
  { id: "draft", label: "Draft" },
  { id: "dispatched", label: "Dispatched" },
  { id: "all", label: "All" }
];

export const SalesOrdersListScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("open");
  const q = useDebouncedValue(search.trim(), 300);

  const { data, isLoading, isRefetching, isError, refetch } = useQuery({
    queryKey: ["sales-orders", "list", q, filter],
    queryFn: () =>
      listSalesOrders({
        q: q || undefined,
        late: filter === "late" ? true : undefined,
        status: filter === "all" || filter === "late" ? undefined : filter
      })
  });

  const openCount =
    (data?.counts?.confirmed?.count ?? 0) + (data?.counts?.part_dispatched?.count ?? 0) || undefined;

  const items = useMemo(
    () =>
      (data?.orders ?? []).map(o => ({
        id: o.id,
        title: `${o.number} · ${o.customerName}`,
        subtitle: [
          formatDocDate(o.orderDate),
          o.expectedDate ? `due ${formatDocDate(o.expectedDate)}` : null,
          o.status === "part_dispatched" ? `${o.dispatchedPercent}% sent` : null,
          o.invoiceState && o.invoiceState !== "not_invoiced" ? o.invoiceStateLabel?.toLowerCase() : null
        ]
          .filter(Boolean)
          .join(" · "),
        meta: formatMoney(o.total),
        status: o.statusLabel
      })),
    [data]
  );

  return (
    <EntityListScreen
      title="Sales orders"
      subtitle="Orders to send out and what has gone"
      icon="cart-outline"
      items={items}
      isLoading={isLoading}
      isRefetching={isRefetching}
      isError={isError}
      errorMessage="Could not load sales orders."
      onRefresh={() => void refetch()}
      onPressItem={id => navigation.navigate("SalesOrderDetail", { orderId: id })}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search number, customer, PO or item"
      emptyTitle="No orders"
      emptyMessage={filter === "open" ? "Nothing waiting to be dispatched." : "Nothing matches."}
      headerExtra={
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow} contentContainerStyle={styles.chips}>
          {FILTERS.map(f => (
            <SelectChip
              key={f.id}
              label={f.label}
              selected={filter === f.id}
              badge={
                f.id === "open"
                  ? openCount
                  : f.id === "late"
                    ? data?.late || undefined
                    : f.id === "draft"
                      ? data?.counts?.draft?.count || undefined
                      : undefined
              }
              onPress={() => setFilter(f.id)}
            />
          ))}
        </ScrollView>
      }
    />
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
