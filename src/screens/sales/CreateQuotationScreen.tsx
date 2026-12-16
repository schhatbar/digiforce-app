import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { Product, ProductVariant } from "@api/productsApi";
import { variantPrice } from "@api/productsApi";
import { createQuotation } from "@api/quotationsApi";
import { LeadSearchPicker } from "@components/sales/LeadSearchPicker";
import { ProductPickerSheet } from "@components/sales/ProductPickerSheet";
import { DocSection } from "@components/sales/SalesDocBits";
import { AppButton } from "@components/ui/AppButton";
import { AppTextInput } from "@components/ui/AppTextInput";
import { KeyboardAwareScrollView } from "@components/ui/KeyboardAwareScrollView";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import type { SalesLead } from "@types/domain";
import { estimateLineTotal, formatMoney } from "@utils/salesDocFormat";
import { theme } from "@theme/theme";

interface DraftLine {
  key: string;
  product: Product;
  variant: ProductVariant | null;
  qty: string;
  discount: string;
}

function parseNumber(text: string): number {
  const n = Number(String(text).replace(/,/g, ""));
  return Number.isFinite(n) ? n : NaN;
}

/** A new draft quotation for a lead or client, from catalogue products. Prices and GST come from the server. */
export const CreateQuotationScreen: React.FC = () => {
  const params = useRoute<RouteProp<RootStackParamList, "CreateQuotation">>().params ?? {};
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const canDiscount = can("quotations.discount");
  const [lead, setLead] = useState<SalesLead | null>(null);
  const [lines, setLines] = useState<DraftLine[]>([]);
  const [notes, setNotes] = useState("");
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fixedCustomer = Boolean(params.leadId || params.clientId);
  const customerName = params.customerName || lead?.companyName || lead?.contactName || "";

  const about = useMemo(
    () =>
      lines.reduce((sum, l) => {
        const qty = parseNumber(l.qty);
        const discount = canDiscount ? parseNumber(l.discount || "0") : 0;
        if (!(qty > 0)) return sum;
        return (
          sum +
          estimateLineTotal({
            unitPrice: variantPrice(l.product, l.variant),
            qty,
            discountPercent: Number.isFinite(discount) ? discount : 0,
            gstRate: l.product.gstRate,
            priceIncludesTax: l.product.priceIncludesTax
          })
        );
      }, 0),
    [lines, canDiscount]
  );

  const save = useMutationFeedback({
    mutationFn: () =>
      createQuotation({
        leadId: params.leadId || lead?.id || undefined,
        clientId: params.clientId || undefined,
        notes: notes.trim() || undefined,
        lines: lines.map(l => ({
          productId: l.product.id,
          variantId: l.variant?.id ?? null,
          qty: parseNumber(l.qty),
          ...(canDiscount && parseNumber(l.discount || "0") > 0 ? { discountPercent: parseNumber(l.discount) } : {})
        }))
      }),
    successMessage: "Draft quotation saved",
    errorMessage: "Could not save the quotation.",
    onSuccess: quote => {
      void queryClient.invalidateQueries({ queryKey: ["quotations"] });
      navigation.replace("QuotationDetail", { quotationId: quote.id });
    }
  });

  const submit = () => {
    if (!fixedCustomer && !lead) return setError("Pick the lead this quotation is for.");
    if (!lines.length) return setError("Add at least one item.");
    const bad = lines.find(l => !(parseNumber(l.qty) > 0));
    if (bad) return setError(`Give a quantity above 0 for ${bad.product.name}.`);
    const badDiscount = canDiscount
      ? lines.find(l => {
          const d = parseNumber(l.discount || "0");
          return !(d >= 0 && d <= 100);
        })
      : null;
    if (badDiscount) return setError(`The discount for ${badDiscount.product.name} must be 0 to 100%.`);
    setError(null);
    save.mutate(undefined);
  };

  const update = (key: string, patch: Partial<DraftLine>) =>
    setLines(prev => prev.map(l => (l.key === key ? { ...l, ...patch } : l)));

  return (
    <ScreenLayout>
      <KeyboardAwareScrollView contentContainerStyle={styles.content}>
        <ScreenHeader title="New quotation" subtitle={customerName || "Draft; send it from the next screen"} />

        {!fixedCustomer ? (
          <DocSection title="Customer" hint="The lead this quotation is for.">
            <LeadSearchPicker selectedLead={lead} onSelectLead={setLead} />
          </DocSection>
        ) : null}

        <DocSection title="Items" hint="Rates and GST come from the catalogue and the customer's price list.">
          {lines.map(l => (
            <View key={l.key} style={styles.line}>
              <View style={styles.lineTop}>
                <View style={styles.lineText}>
                  <Text style={styles.lineName}>
                    {l.product.name}
                    {l.variant ? ` · ${l.variant.name}` : ""}
                  </Text>
                  <Text style={styles.lineMeta}>
                    {formatMoney(variantPrice(l.product, l.variant))}
                    {l.product.unit ? ` / ${l.product.unit}` : ""} · GST {l.product.gstRate}%
                  </Text>
                </View>
                <Pressable
                  accessibilityLabel={`Remove ${l.product.name}`}
                  hitSlop={10}
                  onPress={() => setLines(prev => prev.filter(x => x.key !== l.key))}
                >
                  <Ionicons name="close-circle-outline" size={22} color={theme.colors.textSecondary} />
                </Pressable>
              </View>
              <View style={styles.inputs}>
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Quantity{l.product.unit ? ` (${l.product.unit})` : ""}</Text>
                  <TextInput
                    style={styles.input}
                    value={l.qty}
                    onChangeText={text => update(l.key, { qty: text })}
                    keyboardType="decimal-pad"
                  />
                </View>
                {canDiscount ? (
                  <View style={styles.field}>
                    <Text style={styles.fieldLabel}>Discount (%)</Text>
                    <TextInput
                      style={styles.input}
                      value={l.discount}
                      onChangeText={text => update(l.key, { discount: text })}
                      keyboardType="decimal-pad"
                      placeholder="0"
                      placeholderTextColor={theme.colors.textSecondary}
                    />
                  </View>
                ) : null}
              </View>
            </View>
          ))}
          <AppButton label="Add an item" variant="outline" onPress={() => setPicking(true)} />
          {lines.length ? <Text style={styles.about}>About {formatMoney(about)} with GST</Text> : null}
        </DocSection>

        <DocSection title="Notes" hint="Printed on the quotation.">
          <AppTextInput label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="Optional" />
        </DocSection>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        <AppButton label="Save draft" onPress={submit} loading={save.isPending} disabled={save.isPending} />
      </KeyboardAwareScrollView>

      <ProductPickerSheet
        visible={picking}
        onClose={() => setPicking(false)}
        onPick={(product, variant) => {
          setPicking(false);
          setLines(prev => [
            ...prev,
            { key: `${product.id}-${variant?.id ?? "x"}-${Date.now()}`, product, variant, qty: "1", discount: "" }
          ]);
        }}
      />
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing(3),
    paddingBottom: theme.spacing(12)
  },
  line: {
    paddingVertical: theme.spacing(1.5),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border,
    gap: theme.spacing(1)
  },
  lineTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.spacing(2)
  },
  lineText: {
    flex: 1
  },
  lineName: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.text
  },
  lineMeta: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2
  },
  inputs: {
    flexDirection: "row",
    gap: theme.spacing(2)
  },
  field: {
    flex: 1
  },
  fieldLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: 4
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 15,
    color: theme.colors.text
  },
  about: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing(1)
  },
  error: {
    fontSize: 13,
    color: theme.colors.error,
    marginBottom: theme.spacing(2)
  }
});
