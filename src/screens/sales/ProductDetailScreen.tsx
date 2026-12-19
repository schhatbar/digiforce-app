import React from "react";
import { RefreshControl, StyleSheet, Text, View } from "react-native";
import { RouteProp, useRoute } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { getApiErrorMessage } from "@api/client";
import { getProduct, variantPrice } from "@api/productsApi";
import { DocRow, DocSection } from "@components/sales/SalesDocBits";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenQueryState } from "@components/ui/ScreenQueryState";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import type { RootStackParamList } from "@navigation/routes";
import { formatMoney } from "@utils/salesDocFormat";
import { theme } from "@theme/theme";
import { CustomFieldsCard } from "@components/customFields/CustomFieldsCard";

export const ProductDetailScreen: React.FC = () => {
  const { productId } = useRoute<RouteProp<RootStackParamList, "ProductDetail">>().params;
  const { data: p, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ["products", "detail", productId],
    queryFn: () => getProduct(productId)
  });

  return (
    <ScreenQueryState
      isLoading={isLoading}
      isError={isError || !p}
      errorMessage={getApiErrorMessage(error, "Could not load the product.")}
      onRetry={() => void refetch()}
    >
      {p ? (
        <ScreenLayout>
          <ScreenScrollView
            contentContainerStyle={styles.content}
            refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
          >
            <ScreenHeader
              title={p.name}
              subtitle={[p.kind === "service" ? "Service" : "Goods", p.sku, p.isActive ? null : "Switched off"]
                .filter(Boolean)
                .join(" · ")}
            />
            <DocSection title="Price and tax">
              <DocRow
                label="Sale price"
                value={`${formatMoney(p.salePrice)}${p.unit ? ` / ${p.unit}` : ""}${p.priceIncludesTax ? " incl. GST" : ""}`}
                strong
              />
              <DocRow label="MRP" value={p.mrp != null ? formatMoney(p.mrp) : null} />
              <DocRow label="GST" value={`${p.gstRate}%`} />
              <DocRow label={p.kind === "service" ? "SAC" : "HSN"} value={p.hsnSac || "Not set"} />
              <DocRow label="Category" value={p.category} />
            </DocSection>

            <CustomFieldsCard entity="product" values={p.customFields} container={(body, title) => <DocSection title={title}>{body}</DocSection>} />

            {p.variants.length > 0 ? (
              <DocSection title={`Variants (${p.variants.length})`}>
                {p.variants.map(v => (
                  <View key={v.id} style={styles.variant}>
                    <View style={styles.variantText}>
                      <Text style={styles.variantName}>{v.name}</Text>
                      {v.sku ? <Text style={styles.muted}>{v.sku}</Text> : null}
                    </View>
                    <Text style={[styles.variantPrice, v.isActive === false && styles.muted]}>
                      {v.isActive === false ? "Off" : formatMoney(variantPrice(p, v))}
                    </Text>
                  </View>
                ))}
              </DocSection>
            ) : null}

            {p.kind === "goods" || p.reorderEveryDays ? (
              <DocSection title={p.kind === "goods" ? "Stock and repeat orders" : "Repeat orders"}>
                {p.kind === "goods" ? (
                  <DocRow label="Track stock" value={p.trackStock ? "Tracked" : "Not tracked"} />
                ) : null}
                {p.kind === "goods" && p.trackStock ? (
                  <DocRow
                    label="Reorder level"
                    value={p.reorderLevel != null ? `${p.reorderLevel}${p.unit ? ` ${p.unit}` : ""}` : "No alert"}
                  />
                ) : null}
                <DocRow
                  label="Customers buy again every"
                  value={p.reorderEveryDays ? `${p.reorderEveryDays} days` : "Their usual gap"}
                />
              </DocSection>
            ) : null}

            {p.description ? (
              <DocSection title="Description">
                <Text style={styles.description}>{p.description}</Text>
              </DocSection>
            ) : null}
          </ScreenScrollView>
        </ScreenLayout>
      ) : (
        <View />
      )}
    </ScreenQueryState>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing(3),
    paddingBottom: theme.spacing(10)
  },
  variant: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: theme.spacing(1),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border
  },
  variantText: {
    flex: 1
  },
  variantName: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.text
  },
  variantPrice: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.text
  },
  muted: {
    fontSize: 12,
    color: theme.colors.textSecondary
  },
  description: {
    fontSize: 14,
    color: theme.colors.text,
    lineHeight: 20
  }
});
