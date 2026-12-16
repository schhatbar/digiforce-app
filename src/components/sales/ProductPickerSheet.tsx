import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { listProducts, type Product, type ProductVariant, variantPrice } from "@api/productsApi";
import { AppTextInput } from "@components/ui/AppTextInput";
import { BottomSheetModal } from "@components/ui/BottomSheetModal";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { useDebouncedValue } from "@hooks/useDebouncedValue";
import { formatMoney } from "@utils/salesDocFormat";
import { theme } from "@theme/theme";

interface Props {
  visible: boolean;
  onClose: () => void;
  onPick: (product: Product, variant: ProductVariant | null) => void;
}

/** Search the catalogue and pick a product (and its variant when it has some). */
export const ProductPickerSheet: React.FC<Props> = ({ visible, onClose, onPick }) => {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<Product | null>(null);
  const q = useDebouncedValue(search.trim(), 300);
  const { data, isLoading } = useQuery({
    queryKey: ["products", "picker", q],
    queryFn: () => listProducts({ q: q || undefined, limit: 30 }),
    enabled: visible
  });

  const close = () => {
    setOpen(null);
    onClose();
  };

  const pick = (p: Product, v: ProductVariant | null) => {
    setOpen(null);
    setSearch("");
    onPick(p, v);
  };

  const liveVariants = (p: Product) => p.variants.filter(v => v.isActive !== false);

  return (
    <BottomSheetModal visible={visible} onClose={close} title={open ? open.name : "Add an item"} maxHeight="85%">
      {open ? (
        <View style={styles.list}>
          <Text style={styles.hint}>Pick the variant.</Text>
          {liveVariants(open).map(v => (
            <Pressable key={v.id} style={styles.row} onPress={() => pick(open, v)}>
              <Text style={styles.name}>{v.name}</Text>
              <Text style={styles.price}>{formatMoney(variantPrice(open, v))}</Text>
            </Pressable>
          ))}
          <Pressable onPress={() => setOpen(null)}>
            <Text style={styles.back}>Back to products</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.list}>
          <AppTextInput
            label="Search"
            value={search}
            onChangeText={setSearch}
            placeholder="Name, SKU or HSN"
            autoFocus
          />
          {isLoading ? <LoadingSpinner /> : null}
          {(data?.products ?? []).map(p => (
            <Pressable
              key={p.id}
              style={styles.row}
              onPress={() => (liveVariants(p).length ? setOpen(p) : pick(p, null))}
            >
              <View style={styles.text}>
                <Text style={styles.name}>{p.name}</Text>
                <Text style={styles.meta}>
                  {[p.sku, liveVariants(p).length ? `${liveVariants(p).length} variants` : null, `GST ${p.gstRate}%`]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              </View>
              <Text style={styles.price}>
                {formatMoney(p.salePrice)}
                {p.unit ? ` / ${p.unit}` : ""}
              </Text>
            </Pressable>
          ))}
          {!isLoading && (data?.products ?? []).length === 0 ? (
            <Text style={styles.hint}>No products match.</Text>
          ) : null}
        </View>
      )}
    </BottomSheetModal>
  );
};

const styles = StyleSheet.create({
  list: {
    gap: theme.spacing(1)
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: theme.spacing(2),
    paddingVertical: theme.spacing(1.5),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border
  },
  text: {
    flex: 1
  },
  name: {
    fontSize: 15,
    fontWeight: "600",
    color: theme.colors.text
  },
  meta: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2
  },
  price: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.text
  },
  hint: {
    fontSize: 13,
    color: theme.colors.textSecondary
  },
  back: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.primary,
    paddingVertical: theme.spacing(1.5)
  }
});
