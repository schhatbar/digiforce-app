import React from "react";
import { Alert, Linking, RefreshControl, Share, StyleSheet, Text, View } from "react-native";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { getApiErrorMessage } from "@api/client";
import { decideQuotation, getQuotation, sendQuotation, type SendQuotationResult } from "@api/quotationsApi";
import { orderFromQuotation } from "@api/salesOrdersApi";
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
import { formatDocDate, formatMoney, quotationCanBecomeOrder, quotationIsOpen } from "@utils/salesDocFormat";
import { whatsappUrl } from "@utils/whatsappLink";
import { theme } from "@theme/theme";
import { CustomFieldsCard } from "@components/customFields/CustomFieldsCard";

export const QuotationDetailScreen: React.FC = () => {
  const { quotationId } = useRoute<RouteProp<RootStackParamList, "QuotationDetail">>().params;
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const queryClient = useQueryClient();
  const { can } = usePermissions();

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ["quotations", "detail", quotationId],
    queryFn: () => getQuotation(quotationId)
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["quotations"] });
    void queryClient.invalidateQueries({ queryKey: ["sales-orders"] });
  };

  const share = useMutationFeedback({
    mutationFn: () => sendQuotation(quotationId, {}),
    errorMessage: "Could not get the customer link.",
    onSuccess: (res: SendQuotationResult) => {
      refresh();
      void Share.share({ message: res.whatsappText || res.link });
    }
  });

  const whatsapp = useMutationFeedback({
    mutationFn: () => sendQuotation(quotationId, {}),
    errorMessage: "Could not get the customer link.",
    onSuccess: (res: SendQuotationResult) => {
      refresh();
      const url = whatsappUrl(res.phone, res.whatsappText || res.link);
      if (url) void Linking.openURL(url);
      else void Share.share({ message: res.whatsappText || res.link });
    }
  });

  const email = useMutationFeedback({
    mutationFn: (to: string) => sendQuotation(quotationId, { email: true, to }),
    successMessage: "Quotation emailed with the PDF",
    errorMessage: "Could not email the quotation.",
    onSuccess: refresh
  });

  const decide = useMutationFeedback({
    mutationFn: (outcome: "accepted" | "rejected") => decideQuotation(quotationId, { outcome }),
    successMessage: "Answer saved",
    errorMessage: "Could not save the answer.",
    onSuccess: refresh
  });

  const makeOrder = useMutationFeedback({
    mutationFn: (markAccepted: boolean) => orderFromQuotation(quotationId, { markAccepted }),
    successMessage: "Sales order made",
    errorMessage: "Could not make the order.",
    onSuccess: order => {
      refresh();
      navigation.navigate("SalesOrderDetail", { orderId: order.id });
    }
  });

  const quote = data?.quotation;
  const allowed = data?.can;
  const busy = share.isPending || whatsapp.isPending || email.isPending || decide.isPending || makeOrder.isPending;

  return (
    <ScreenQueryState
      isLoading={isLoading}
      isError={isError || !quote}
      errorMessage={getApiErrorMessage(error, "Could not load the quotation.")}
      onRetry={() => void refetch()}
    >
      {quote ? (
        <ScreenLayout>
          <ScreenScrollView
            contentContainerStyle={styles.content}
            refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
          >
            <ScreenHeader title={quote.number} subtitle={quote.customerName} />
            <View style={styles.hero}>
              <SalesDocStatusChip status={quote.superseded ? "cancelled" : quote.status} label={quote.superseded ? "Older version" : quote.statusLabel} />
              <Text style={styles.heroTotal}>{formatMoney(quote.total)}</Text>
              <Text style={styles.heroMeta}>
                {[
                  formatDocDate(quote.issueDate),
                  quote.validUntil ? `valid until ${formatDocDate(quote.validUntil)}` : null
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </View>

            {!quote.superseded ? (
              <View style={styles.actions}>
                {allowed?.send && (quote.status === "draft" || quote.status === "sent") ? (
                  <>
                    <AppButton
                      label="Send on WhatsApp"
                      onPress={() => whatsapp.mutate(undefined)}
                      loading={whatsapp.isPending}
                      disabled={busy}
                    />
                    {quote.customer.email ? (
                      <AppButton
                        label={`Email to ${quote.customer.email}`}
                        variant="outline"
                        onPress={() =>
                          Alert.alert("Email the quotation", `Send ${quote.number} with the PDF to ${quote.customer.email}?`, [
                            { text: "Cancel", style: "cancel" },
                            { text: "Send", onPress: () => email.mutate(quote.customer.email as string) }
                          ])
                        }
                        loading={email.isPending}
                        disabled={busy}
                      />
                    ) : null}
                    <AppButton
                      label="Share the customer link"
                      variant="outline"
                      onPress={() => share.mutate(undefined)}
                      loading={share.isPending}
                      disabled={busy}
                    />
                  </>
                ) : null}
                {allowed?.decide && quotationIsOpen(quote.status) && quote.status !== "draft" ? (
                  <View style={styles.pair}>
                    <AppButton
                      label="Customer said yes"
                      variant="outline"
                      style={styles.half}
                      onPress={() =>
                        Alert.alert("Customer accepted", `Record ${quote.number} as accepted?`, [
                          { text: "Cancel", style: "cancel" },
                          { text: "Accepted", onPress: () => decide.mutate("accepted") }
                        ])
                      }
                      disabled={busy}
                    />
                    <AppButton
                      label="Turned down"
                      variant="outline"
                      style={styles.half}
                      onPress={() =>
                        Alert.alert("Turned down", `Record ${quote.number} as turned down?`, [
                          { text: "Cancel", style: "cancel" },
                          { text: "Turned down", style: "destructive", onPress: () => decide.mutate("rejected") }
                        ])
                      }
                      disabled={busy || Boolean(quote.orderId)}
                    />
                  </View>
                ) : null}
                {can("orders.create") && quotationCanBecomeOrder(quote) &&
                (quote.status === "accepted" || allowed?.decide) ? (
                  <AppButton
                    label="Make sales order"
                    variant="dark"
                    onPress={() =>
                      Alert.alert(
                        "Make sales order",
                        quote.status === "sent"
                          ? `This also records ${quote.number} as accepted. The order starts as a draft.`
                          : "The order starts as a draft you can confirm.",
                        [
                          { text: "Cancel", style: "cancel" },
                          { text: "Make order", onPress: () => makeOrder.mutate(quote.status === "sent") }
                        ]
                      )
                    }
                    loading={makeOrder.isPending}
                    disabled={busy}
                  />
                ) : null}
                {quote.orderId && can("orders.view") ? (
                  <AppButton
                    label="Open the sales order"
                    variant="outline"
                    onPress={() => navigation.navigate("SalesOrderDetail", { orderId: quote.orderId as string })}
                  />
                ) : null}
              </View>
            ) : null}

            <DocSection title="Customer">
              <DocRow label="Name" value={quote.customer.name} />
              <DocRow label="Contact" value={quote.customer.contactName} />
              <DocRow label="Phone" value={quote.customer.phone} />
              <DocRow label="Email" value={quote.customer.email} />
              <DocRow label="GSTIN" value={quote.customer.gstin} />
              <DocRow label="Bill to" value={quote.customer.billingAddress} />
            </DocSection>

            <CustomFieldsCard entity="quotation" values={quote.customFields} container={(body, title) => <DocSection title={title}>{body}</DocSection>} />

            <DocSection title={`Items (${quote.lines.length})`}>
              {quote.lines.map(line => (
                <DocLineRow key={line.id} line={line} />
              ))}
            </DocSection>

            <DocSection title="Totals">
              <DocTotals
                subtotal={quote.subtotal}
                discountTotal={quote.discountTotal}
                taxTotal={quote.taxTotal}
                roundOff={quote.roundOff}
                total={quote.total}
                taxType={quote.taxType}
              />
            </DocSection>

            {quote.sentAt || quote.decidedAt ? (
              <DocSection title="Answer">
                <DocRow label="Sent" value={formatDocDate(quote.sentAt)} />
                <DocRow label="Sent to" value={quote.sentTo} />
                <DocRow label="Answered" value={formatDocDate(quote.decidedAt)} />
                <DocRow label="Accepted by" value={quote.acceptedName} />
                <DocRow label="Reason" value={quote.rejectReason} />
              </DocSection>
            ) : null}

            {quote.notes ? (
              <DocSection title="Notes">
                <Text style={styles.note}>{quote.notes}</Text>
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
  pair: {
    flexDirection: "row",
    gap: theme.spacing(1.5)
  },
  half: {
    flex: 1
  },
  note: {
    fontSize: 14,
    color: theme.colors.text,
    lineHeight: 20
  }
});
