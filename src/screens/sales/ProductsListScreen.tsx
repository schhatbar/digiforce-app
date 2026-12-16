import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { listProducts, type ProductKind } from "@api/productsApi";
import { EntityListScreen } from "@components/ui/EntityListScreen";
import { SelectChip } from "@components/ui/SelectChip";
import { useDebouncedValue } from "@hooks/useDebouncedValue";
import type { RootStackParamList } from "@navigation/routes";
import { formatMoney } from "@utils/salesDocFormat";
import { theme } from "@theme/theme";

const KINDS: Array<{ id: "all" | ProductKind; label: string }> = [
  { id: "all", label: "All" },
  { id: "goods", label: "Goods" },
  { id: "service", label: "Services" }
];

export const ProductsListScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [search, setSearch] = useState("");
  const [kind, setKind] = useState<"all" | ProductKind>("all");
  const q = useDebouncedValue(search.trim(), 300);

  const { data, isLoading, isRefetching, isError, refetch } = useQuery({
    queryKey: ["products", "list", q, kind],
    queryFn: () => listProducts({ q: q || undefined, kind: kind === "all" ? undefined : kind })
  });

  const items = useMemo(
    () =>
      (data?.products ?? []).map(p => ({
        id: p.id,
        title: p.name,
        subtitle: [p.sku, p.category].filter(Boolean).join(" · "),
        meta: `${formatMoney(p.salePrice)}${p.unit ? ` / ${p.unit}` : ""} · GST ${p.gstRate}%${
          p.variants.length ? ` · ${p.variants.length} variant${p.variants.length === 1 ? "" : "s"}` : ""
        }`
      })),
    [data]
  );

  return (
    <EntityListScreen
      title="Products"
      subtitle="What you sell, with prices and GST"
      icon="pricetags-outline"
      items={items}
      isLoading={isLoading}
      isRefetching={isRefetching}
      isError={isError}
      errorMessage="Could not load products."
      onRefresh={() => void refetch()}
      onPressItem={id => navigation.navigate("ProductDetail", { productId: id })}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search name, SKU or HSN"
      emptyTitle="No products"
      emptyMessage={q ? "Nothing matches that search." : "Products are added on the web app."}
      headerExtra={
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow} contentContainerStyle={styles.chips}>
          {KINDS.map(k => (
            <SelectChip
              key={k.id}
              label={k.label}
              selected={kind === k.id}
              badge={
                k.id === "goods" ? data?.counts?.goods : k.id === "service" ? data?.counts?.service : undefined
              }
              onPress={() => setKind(k.id)}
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
