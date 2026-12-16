import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { listQuotations } from "@api/quotationsApi";
import { listSalesOrders } from "@api/salesOrdersApi";
import { SalesDocStatusChip } from "@components/sales/SalesDocStatusChip";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import { formatDocDate, formatMoney } from "@utils/salesDocFormat";
import { theme } from "@theme/theme";

interface Props {
  leadId?: string;
  clientId?: string;
  customerName?: string;
}

/** Quotations and sales orders of one lead or client, with a New quotation button. */
export const CustomerSalesPanel: React.FC<Props> = ({ leadId, clientId, customerName }) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { canViewQuotations, canCreateQuotation, canViewSalesOrders } = usePermissions();
  const filter = leadId ? { leadId } : { clientId };

  const quotes = useQuery({
    queryKey: ["quotations", "customer", leadId ?? null, clientId ?? null],
    queryFn: () => listQuotations({ ...filter, limit: 10 }),
    enabled: canViewQuotations && Boolean(leadId || clientId)
  });
  const orders = useQuery({
    queryKey: ["sales-orders", "customer", leadId ?? null, clientId ?? null],
    queryFn: () => listSalesOrders({ ...filter, limit: 10 }),
    enabled: canViewSalesOrders && Boolean(leadId || clientId)
  });

  if (!canViewQuotations && !canViewSalesOrders) return null;
  const quoteRows = (quotes.data?.quotations ?? []).filter(q => !q.superseded);
  const orderRows = orders.data?.orders ?? [];

  return (
    <View style={styles.wrap}>
      {canViewQuotations ? (
        <AppCard>
          <View style={styles.head}>
            <Text style={styles.title}>Quotations</Text>
            {canCreateQuotation ? (
              <AppButton
                label="New quotation"
                compact
                onPress={() =>
                  navigation.navigate("CreateQuotation", { leadId, clientId, customerName })
                }
              />
            ) : null}
          </View>
          {quotes.isLoading ? <Text style={styles.muted}>Loading…</Text> : null}
          {quotes.isError ? <Text style={styles.muted}>Could not load quotations.</Text> : null}
          {!quotes.isLoading && !quotes.isError && quoteRows.length === 0 ? (
            <Text style={styles.muted}>No quotations yet.</Text>
          ) : null}
          {quoteRows.map(q => (
            <Pressable
              key={q.id}
              style={styles.row}
              onPress={() => navigation.navigate("QuotationDetail", { quotationId: q.id })}
            >
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>{q.number}</Text>
                <Text style={styles.muted}>
                  {formatDocDate(q.issueDate)} · {formatMoney(q.total)}
                </Text>
              </View>
              <SalesDocStatusChip status={q.status} label={q.statusLabel} />
            </Pressable>
          ))}
        </AppCard>
      ) : null}

      {canViewSalesOrders ? (
        <AppCard>
          <Text style={styles.title}>Sales orders</Text>
          {orders.isLoading ? <Text style={styles.muted}>Loading…</Text> : null}
          {orders.isError ? <Text style={styles.muted}>Could not load orders.</Text> : null}
          {!orders.isLoading && !orders.isError && orderRows.length === 0 ? (
            <Text style={styles.muted}>No orders yet.</Text>
          ) : null}
          {orderRows.map(o => (
            <Pressable
              key={o.id}
              style={styles.row}
              onPress={() => navigation.navigate("SalesOrderDetail", { orderId: o.id })}
            >
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>{o.number}</Text>
                <Text style={styles.muted}>
                  {formatDocDate(o.orderDate)} · {formatMoney(o.total)}
                  {o.status === "part_dispatched" ? ` · ${o.dispatchedPercent}% sent` : ""}
                </Text>
              </View>
              <SalesDocStatusChip status={o.status} label={o.statusLabel} />
            </Pressable>
          ))}
        </AppCard>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    gap: theme.spacing(2)
  },
  head: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing(1)
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(1)
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(2),
    paddingVertical: theme.spacing(1.25),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border
  },
  rowText: {
    flex: 1
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.text
  },
  muted: {
    fontSize: 12,
    color: theme.colors.textSecondary
  }
});
