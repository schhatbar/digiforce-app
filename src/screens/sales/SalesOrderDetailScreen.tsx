import React from "react";
import { Alert, RefreshControl, StyleSheet, Text, View } from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { getApiErrorMessage } from "@api/client";
import { completeDispatch, confirmSalesOrder, getSalesOrder, type Dispatch } from "@api/salesOrdersApi";
import { DocLineRow, DocRow, DocSection, DocTotals } from "@components/sales/SalesDocBits";
import { SalesDocStatusChip } from "@components/sales/SalesDocStatusChip";
import { AppButton } from "@components/ui/AppButton";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenQueryState } from "@components/ui/ScreenQueryState";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { usePermissions } from "@hooks/usePermissions";
import type { RootStackParamList } from "@navigation/routes";
import { formatDocDate, formatMoney, formatQty } from "@utils/salesDocFormat";
import { theme } from "@theme/theme";
import { CustomFieldsCard } from "@components/customFields/CustomFieldsCard";

/** "2 items, 85 in all" (the order's list of dispatches has counts, not lines). */
function dispatchSummary(d: Dispatch): string {
  if (d.lines?.length) return d.lines.map(l => `${formatQty(l.qty, l.unit)} ${l.name}`).join(", ");
  const items = d.lineCount ?? 0;
  return `${items} ${items === 1 ? "item" : "items"}, ${formatQty(d.qty ?? 0)} in all`;
}

export const SalesOrderDetailScreen: React.FC = () => {
  const { orderId } = useRoute<RouteProp<RootStackParamList, "SalesOrderDetail">>().params;
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const { can } = usePermissions();

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ["sales-orders", "detail", orderId],
    queryFn: () => getSalesOrder(orderId)
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["sales-orders"] });
    void queryClient.invalidateQueries({ queryKey: ["quotations"] });
  };

  const confirm = useMutationFeedback({
    mutationFn: () => confirmSalesOrder(orderId),
    successMessage: "Order confirmed",
    errorMessage: "Could not confirm the order.",
    onSuccess: res => {
      refresh();
      if (res.short.length) {
        Alert.alert(
          "Confirmed, but stock is short",
          res.short.map(s => `${s.name}: ${formatQty(s.short, s.unit)} short`).join("\n")
        );
      }
    }
  });

  const markSent = useMutationFeedback({
    mutationFn: (dispatchId: string) => completeDispatch(dispatchId),
    successMessage: "Marked as dispatched",
    errorMessage: "Could not mark it as dispatched.",
    onSuccess: refresh
  });

  const order = data?.order;
  const allowed = data?.can;
  const stock = data?.stockByLine ?? {};

  const askMarkSent = (d: Dispatch) =>
    Alert.alert(
      `Mark ${d.number} as dispatched`,
      `${dispatchSummary(d)}\n\nStock goes out now.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Dispatched", onPress: () => markSent.mutate(d.id) }
      ]
    );

  return (
    <ScreenQueryState
      isLoading={isLoading}
      isError={isError || !order}
      errorMessage={getApiErrorMessage(error, "Could not load the order.")}
      onRetry={() => void refetch()}
    >
      {order ? (
        <ScreenLayout>
          <ScreenScrollView
            contentContainerStyle={styles.content}
            refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
          >
            <ScreenHeader title={order.number} subtitle={order.customerName} />
            <View style={styles.hero}>
              <View style={styles.chips}>
                <SalesDocStatusChip status={order.status} label={order.statusLabel} />
                {data?.invoicing?.accountingOn && order.status !== "draft" && order.status !== "cancelled" ? (
                  <SalesDocStatusChip status={data.invoicing.state} label={data.invoicing.stateLabel} />
                ) : null}
              </View>
              <Text style={styles.heroTotal}>{formatMoney(order.total)}</Text>
              <Text style={styles.heroMeta}>
                {[
                  formatDocDate(order.orderDate),
                  order.expectedDate ? `expected by ${formatDocDate(order.expectedDate)}` : null,
                  order.status === "part_dispatched" ? `${order.dispatchedPercent}% sent` : null
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </View>

            <View style={styles.actions}>
              {order.status === "draft" && allowed?.confirm ? (
                <AppButton
                  label="Confirm order"
                  onPress={() =>
                    Alert.alert("Confirm order", "Stock is held for this order and the items can no longer be changed.", [
                      { text: "Cancel", style: "cancel" },
                      { text: "Confirm", onPress: () => confirm.mutate(undefined) }
                    ])
                  }
                  loading={confirm.isPending}
                />
              ) : null}
              {order.quotationId && can("quotations.view") ? (
                <AppButton
                  label="Open the quotation"
                  variant="outline"
                  onPress={() => navigation.navigate("QuotationDetail", { quotationId: order.quotationId as string })}
                />
              ) : null}
            </View>

            <DocSection
              title={`Items (${order.lines.length})`}
              hint={order.status === "draft" ? undefined : "Sent and left to send per item."}
            >
              {order.lines.map(line => {
                const s = stock[line.id];
                const parts =
                  order.status === "draft" || order.status === "cancelled"
                    ? [s && s.free < line.qty ? `only ${formatQty(Math.max(s.free, 0), line.unit)} free in stock` : null]
                    : [
                        line.leftQty <= 0
                          ? "all sent"
                          : line.dispatchedQty > 0
                            ? `${formatQty(line.dispatchedQty, line.unit)} sent · ${formatQty(line.leftQty, line.unit)} to send`
                            : `${formatQty(line.leftQty, line.unit)} to send`
                      ];
                return (
                  <DocLineRow
                    key={line.id}
                    line={line}
                    extra={parts.filter(Boolean).join(" · ") || null}
                    extraOk={order.status !== "draft" && line.leftQty <= 0}
                  />
                );
              })}
            </DocSection>

            <CustomFieldsCard entity="sales_order" values={order.customFields} container={(body, title) => <DocSection title={title}>{body}</DocSection>} />

            {allowed?.dispatchView !== false && data?.dispatches.length ? (
              <DocSection title="Dispatches" hint="Delivery challans for this order.">
                {data.dispatches.map(d => (
                  <View key={d.id} style={styles.dispatch}>
                    <View style={styles.dispatchTop}>
                      <Text style={styles.dispatchNo}>{d.number}</Text>
                      <SalesDocStatusChip status={d.status} label={d.statusLabel || d.status} />
                    </View>
                    <Text style={styles.dispatchMeta}>
                      {dispatchSummary(d)}
                    </Text>
                    {d.transporter || d.vehicleNumber || d.trackingNumber ? (
                      <Text style={styles.dispatchMeta}>
                        {[d.transporter, d.vehicleNumber, d.trackingNumber].filter(Boolean).join(" · ")}
                      </Text>
                    ) : null}
                    {d.status === "dispatched" && (d.dispatchedAt || d.dispatchDate) ? (
                      <Text style={styles.dispatchMeta}>Sent {formatDocDate(d.dispatchedAt || d.dispatchDate)}</Text>
                    ) : null}
                    {d.status === "packing" && allowed?.dispatchComplete ? (
                      <AppButton
                        label="Mark as dispatched"
                        variant="outline"
                        compact
                        onPress={() => askMarkSent(d)}
                        loading={markSent.isPending && markSent.variables === d.id}
                        disabled={markSent.isPending}
                        style={styles.dispatchBtn}
                      />
                    ) : null}
                  </View>
                ))}
              </DocSection>
            ) : null}

            {data?.invoicing?.accountingOn && data.invoicing.invoices.length ? (
              <DocSection title="Invoices" hint="Made in Accounting on the web app.">
                {data.invoicing.invoices.map(inv => (
                  <DocRow
                    key={inv.id}
                    label={`${inv.number || "Draft"} · ${inv.state === "posted" ? "posted" : "draft"}`}
                    value={inv.total != null ? formatMoney(inv.total) : null}
                  />
                ))}
              </DocSection>
            ) : null}

            <DocSection title="Totals">
              <DocTotals
                subtotal={order.subtotal}
                discountTotal={order.discountTotal}
                taxTotal={order.taxTotal}
                roundOff={order.roundOff}
                total={order.total}
              />
            </DocSection>

            <DocSection title="Customer">
              <DocRow label="Name" value={order.customer.name} />
              <DocRow label="Contact" value={order.customer.contactName} />
              <DocRow label="Phone" value={order.customer.phone} />
              <DocRow label="PO number" value={order.customerPoNumber} />
              <DocRow label="Deliver to" value={order.customer.shippingAddress || order.customer.billingAddress} />
            </DocSection>

            {order.cancelReason ? (
              <DocSection title="Cancelled">
                <Text style={styles.note}>{order.cancelReason}</Text>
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
  hero: {
    gap: theme.spacing(1),
    marginBottom: theme.spacing(2)
  },
  chips: {
    flexDirection: "row",
    gap: theme.spacing(1)
  },
  heroTotal: {
    fontSize: 26,
    fontWeight: "800",
    color: theme.colors.text
  },
  heroMeta: {
    fontSize: 13,
    color: theme.colors.textSecondary
  },
  actions: {
    gap: theme.spacing(1.5),
    marginBottom: theme.spacing(2)
  },
  dispatch: {
    paddingVertical: theme.spacing(1.5),
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border,
    gap: 4
  },
  dispatchTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  dispatchNo: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.text
  },
  dispatchMeta: {
    fontSize: 12,
    color: theme.colors.textSecondary
  },
  dispatchBtn: {
    marginTop: theme.spacing(1),
    alignSelf: "flex-start"
  },
  note: {
    fontSize: 14,
    color: theme.colors.text
  }
});
