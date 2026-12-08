import { useMemo, useState } from "react";
import { Alert, Pressable, Share, StyleSheet, Switch, Text, View } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createClientPaymentLink,
  listClientPaymentLinkProposals,
  listClientPaymentLinks,
  resendClientPaymentLink,
  revokeClientPaymentLink,
  scheduleRowLabel,
  type ClientPaymentLink,
  type CreatePaymentLinkBody
} from "@api/clientPaymentLinksApi";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { AppTextInput } from "@components/ui/AppTextInput";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { useAppToast } from "@hooks/useAppToast";
import { useMutationFeedback } from "@hooks/useMutationFeedback";
import { formatDateDisplay } from "@utils/dateFormat";
import { theme } from "@theme/theme";

type Props = {
  clientId: string;
  /** Client email on file, shown as the default recipient. */
  clientEmail?: string;
  canManage: boolean;
};

const INDEPENDENT = "__independent__";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function inr(n: number): string {
  return `₹${Math.round(Number(n) || 0).toLocaleString("en-IN")}`;
}

function proposalCode(id: string, stored?: string): string {
  if (stored) return stored;
  return id ? `PR${id.slice(-8).toUpperCase()}` : "Proposal";
}

/** Web parity: the Payment links tab on a client (create, email, resend, revoke). */
export function ClientPaymentLinksPanel({ clientId, clientEmail, canManage }: Props) {
  const queryClient = useQueryClient();
  const toast = useAppToast();

  const [showCreate, setShowCreate] = useState(false);
  const [linkFor, setLinkFor] = useState<string>(INDEPENDENT);
  const [installmentIndex, setInstallmentIndex] = useState<number | null>(null);
  const [useCustomAmount, setUseCustomAmount] = useState(false);
  const [amount, setAmount] = useState("");
  const [purposeLabel, setPurposeLabel] = useState("");
  const [sendEmail, setSendEmail] = useState(true);
  const [emailTo, setEmailTo] = useState("");
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [result, setResult] = useState<(ClientPaymentLink & { resent?: boolean }) | null>(null);
  const [resendId, setResendId] = useState<string | null>(null);
  const [resendTo, setResendTo] = useState("");

  const linksQuery = useQuery({
    queryKey: ["client-payment-links", clientId],
    queryFn: () => listClientPaymentLinks(clientId),
    enabled: canManage && Boolean(clientId)
  });

  const proposalsQuery = useQuery({
    queryKey: ["client-payment-link-options", clientId],
    queryFn: () => listClientPaymentLinkProposals(clientId),
    enabled: canManage && Boolean(clientId) && showCreate
  });
  const proposals = proposalsQuery.data ?? [];
  const selectedProposal = useMemo(
    () => proposals.find(p => p.id === linkFor) ?? null,
    [proposals, linkFor]
  );
  const independent = linkFor === INDEPENDENT;
  const hasSchedule = Boolean(selectedProposal?.paymentSchedule.length);
  const customAmount = independent || useCustomAmount;

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["client-payment-links", clientId] });
    void queryClient.invalidateQueries({ queryKey: ["client-history", clientId] });
  };

  const resetForm = () => {
    setLinkFor(INDEPENDENT);
    setInstallmentIndex(null);
    setUseCustomAmount(false);
    setAmount("");
    setPurposeLabel("");
    setSendEmail(true);
    setEmailTo("");
    setErrors({});
  };

  const reportDelivery = (link: ClientPaymentLink, what: string) => {
    const d = link.emailDelivery;
    if (d?.sent) toast.success(`${what} and emailed to ${d.to}`);
    else if (d) toast.error(`${what}, but the email was not sent: ${d.error || "unknown error"}`);
    else toast.success(what);
  };

  const createMut = useMutationFeedback({
    mutationFn: (body: CreatePaymentLinkBody) => createClientPaymentLink(clientId, body),
    errorMessage: "Could not create payment link",
    onSuccess: link => {
      reportDelivery(link, "Payment link created");
      setResult(link);
      setShowCreate(false);
      resetForm();
      invalidate();
    }
  });

  const resendMut = useMutationFeedback({
    mutationFn: (vars: { linkId: string; emailTo?: string }) =>
      resendClientPaymentLink(clientId, vars.linkId, vars.emailTo),
    errorMessage: "Could not resend payment link",
    onSuccess: link => {
      if (link.emailDelivery?.sent) toast.success(`Payment link sent to ${link.emailDelivery.to}`);
      else toast.error(`The email was not sent: ${link.emailDelivery?.error || "unknown error"}`);
      setResult({ ...link, resent: true });
      setResendId(null);
      invalidate();
    }
  });

  const revokeMut = useMutationFeedback({
    mutationFn: (linkId: string) => revokeClientPaymentLink(clientId, linkId),
    successMessage: "Payment link revoked",
    errorMessage: "Could not revoke payment link",
    onSuccess: invalidate
  });

  if (!canManage) return null;

  const onCreate = () => {
    const next: Record<string, string> = {};
    const amt = Math.round(Number(amount) || 0);
    if (customAmount) {
      if (!Number.isFinite(amt) || amt <= 0) next.amount = "Enter a whole-rupee amount greater than zero.";
      if (!purposeLabel.trim()) next.purposeLabel = independent ? "Enter what the payment is for." : "Label is required for a custom amount.";
    } else if (hasSchedule && installmentIndex == null) {
      next.installment = "Select an installment from the schedule.";
    }
    if (sendEmail && emailTo.trim() && !EMAIL_RE.test(emailTo.trim())) {
      next.emailTo = "Enter a valid email address.";
    }
    if (sendEmail && !emailTo.trim() && !clientEmail) {
      next.emailTo = "This client has no email on file. Enter one.";
    }
    setErrors(next);
    const first = Object.values(next)[0];
    if (first) {
      toast.error(first);
      return;
    }
    const body: CreatePaymentLinkBody = {};
    if (!independent) body.proposalId = linkFor;
    if (customAmount) {
      body.amount = amt;
      body.purposeLabel = purposeLabel.trim();
    }
    if (!independent && installmentIndex != null) body.installmentIndex = installmentIndex;
    if (sendEmail) {
      body.sendEmail = true;
      if (emailTo.trim()) body.emailTo = emailTo.trim();
    }
    createMut.mutate(body);
  };

  const confirmRevoke = (link: ClientPaymentLink) => {
    Alert.alert(
      "Revoke payment link?",
      `The client will no longer be able to open the link for ${inr(link.amount)} (${link.purposeLabel || "payment"}).`,
      [
        { text: "Keep", style: "cancel" },
        { text: "Revoke", style: "destructive", onPress: () => revokeMut.mutate(link.id) }
      ]
    );
  };

  const openResend = (link: ClientPaymentLink) => {
    setResendTo(link.emailedTo || link.email || clientEmail || "");
    setResendId(link.id);
  };

  const sendResend = (link: ClientPaymentLink) => {
    const to = resendTo.trim();
    if (to && !EMAIL_RE.test(to)) {
      toast.error("Enter a valid email address.");
      return;
    }
    resendMut.mutate({ linkId: link.id, emailTo: to || undefined });
  };

  const links = linksQuery.data ?? [];

  return (
    <View>
      <Text style={styles.sectionTitle}>Payment links</Text>
      <Text style={styles.hint}>
        Send the client a link to pay online or by UPI QR: an independent amount, or an installment of an
        accepted proposal.
      </Text>

      {result ? (
        <AppCard style={styles.resultCard}>
          <Text style={styles.cardTitle}>{result.resent ? "Payment link resent" : "Payment link ready"}</Text>
          {result.emailDelivery?.sent ? (
            <Text style={styles.okText}>Emailed to {result.emailDelivery.to}.</Text>
          ) : result.emailDelivery ? (
            <Text style={styles.errorText}>Not emailed: {result.emailDelivery.error}</Text>
          ) : null}
          {result.renewed ? (
            <Text style={styles.warnText}>
              This link was made before links could be resent, so it has a new address. The old address no
              longer works.
            </Text>
          ) : null}
          <Text style={styles.meta}>
            {inr(result.amount)}
            {result.purposeLabel ? ` · ${result.purposeLabel}` : ""}
          </Text>
          {result.publicUrl ? (
            <>
              <Text style={styles.linkText} selectable>
                {result.publicUrl}
              </Text>
              <Text style={styles.metaSmall}>Long-press the link to copy, or share it.</Text>
              <AppButton
                label="Share link"
                onPress={() =>
                  void Share.share({
                    message: `${result.purposeLabel || "Payment"} (${inr(result.amount)}): ${result.publicUrl}`,
                    title: "Payment link"
                  })
                }
                style={styles.btnGap}
              />
            </>
          ) : null}
          <AppButton label="Done" variant="outline" onPress={() => setResult(null)} style={styles.btnGap} />
        </AppCard>
      ) : null}

      {!showCreate ? (
        <AppButton label="Create payment link" onPress={() => setShowCreate(true)} />
      ) : (
        <AppCard style={styles.card}>
          <Text style={styles.cardTitle}>New payment link</Text>
          <Text style={styles.meta}>Link for</Text>
          {proposalsQuery.isLoading ? <LoadingSpinner /> : null}
          <View style={styles.chipRow}>
            <Chip
              label="Independent payment"
              active={independent}
              onPress={() => {
                setLinkFor(INDEPENDENT);
                setInstallmentIndex(null);
                setUseCustomAmount(false);
              }}
            />
            {proposals.map(p => (
              <Chip
                key={p.id}
                label={`${proposalCode(p.id, p.proposalCode)} · ${inr(p.total)}`}
                active={linkFor === p.id}
                onPress={() => {
                  setLinkFor(p.id);
                  setInstallmentIndex(null);
                  setPurposeLabel("");
                  setErrors({});
                }}
              />
            ))}
          </View>
          {!proposalsQuery.isLoading && proposals.length === 0 ? (
            <Text style={styles.metaSmall}>No accepted proposals for this client, so only an independent link.</Text>
          ) : null}

          {!independent && hasSchedule ? (
            <>
              <Text style={styles.meta}>Schedule installment</Text>
              <View style={styles.chipRow}>
                {selectedProposal!.paymentSchedule.map(row => (
                  <Chip
                    key={row.index}
                    label={scheduleRowLabel(row, inr)}
                    active={installmentIndex === row.index && !useCustomAmount}
                    onPress={() => {
                      setInstallmentIndex(row.index);
                      setUseCustomAmount(false);
                      setErrors(prev => ({ ...prev, installment: undefined }));
                    }}
                  />
                ))}
              </View>
              {errors.installment ? <Text style={styles.errorText}>{errors.installment}</Text> : null}
            </>
          ) : null}

          {!independent ? (
            <View style={styles.switchRow}>
              <View style={styles.switchText}>
                <Text style={styles.switchLabel}>Use custom amount</Text>
                <Text style={styles.metaSmall}>A whole-rupee adjustment instead of the schedule row.</Text>
              </View>
              <Switch
                value={useCustomAmount}
                onValueChange={setUseCustomAmount}
                trackColor={{ false: theme.colors.border, true: theme.colors.primaryLight }}
                thumbColor={useCustomAmount ? theme.colors.primary : theme.colors.surface}
              />
            </View>
          ) : null}

          {customAmount ? (
            <>
              <AppTextInput
                label="Amount (₹)"
                value={amount}
                onChangeText={t => {
                  setAmount(t.replace(/[^0-9]/g, ""));
                  setErrors(prev => ({ ...prev, amount: undefined }));
                }}
                keyboardType="number-pad"
                error={errors.amount}
              />
              <AppTextInput
                label="What is it for"
                value={purposeLabel}
                onChangeText={t => {
                  setPurposeLabel(t);
                  setErrors(prev => ({ ...prev, purposeLabel: undefined }));
                }}
                placeholder={independent ? "e.g. Advance for SEO" : "e.g. Payment 2 adjustment"}
                maxLength={120}
                error={errors.purposeLabel}
              />
            </>
          ) : null}

          <View style={styles.switchRow}>
            <View style={styles.switchText}>
              <Text style={styles.switchLabel}>Email this link to the client</Text>
              <Text style={styles.metaSmall}>With a Pay now button. You are copied and replies come to you.</Text>
            </View>
            <Switch
              value={sendEmail}
              onValueChange={setSendEmail}
              trackColor={{ false: theme.colors.border, true: theme.colors.primaryLight }}
              thumbColor={sendEmail ? theme.colors.primary : theme.colors.surface}
            />
          </View>
          {sendEmail ? (
            <AppTextInput
              label="Send to"
              value={emailTo}
              onChangeText={t => {
                setEmailTo(t);
                setErrors(prev => ({ ...prev, emailTo: undefined }));
              }}
              placeholder={clientEmail || "client@example.com"}
              autoCapitalize="none"
              keyboardType="email-address"
              error={errors.emailTo}
            />
          ) : null}

          <AppButton label="Create link" onPress={onCreate} loading={createMut.isPending} />
          <AppButton
            label="Cancel"
            variant="outline"
            onPress={() => {
              setShowCreate(false);
              resetForm();
            }}
            style={styles.btnGap}
          />
        </AppCard>
      )}

      <Text style={styles.subTitle}>Links</Text>
      {linksQuery.isLoading ? (
        <LoadingSpinner />
      ) : links.length === 0 ? (
        <Text style={styles.emptyText}>No payment links yet.</Text>
      ) : (
        links.map(link => {
          const active = link.status === "active";
          const canResend = active && !link.paid;
          return (
            <AppCard key={link.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={[styles.cardTitle, styles.flex]}>{link.purposeLabel || "Payment"}</Text>
                <Text style={styles.amount}>{inr(link.amount)}</Text>
              </View>
              <View style={styles.badgeRow}>
                <StatusBadge link={link} />
                <Text style={styles.metaSmall}>
                  {link.standalone ? "Independent" : link.installmentIndex != null ? `Installment #${link.installmentIndex + 1}` : "Proposal"}
                  {link.expiresAt ? ` · expires ${formatDateDisplay(link.expiresAt)}` : ""}
                </Text>
              </View>
              {link.emailedTo ? (
                <Text style={styles.metaSmall}>
                  Emailed to {link.emailedTo}
                  {link.emailedAt ? ` · ${formatDateDisplay(link.emailedAt)}` : ""}
                </Text>
              ) : null}
              {link.createdByName ? <Text style={styles.metaSmall}>Created by {link.createdByName}</Text> : null}

              {resendId === link.id ? (
                <View style={styles.resendBox}>
                  <AppTextInput
                    label="Send to"
                    value={resendTo}
                    onChangeText={setResendTo}
                    placeholder={clientEmail || "client@example.com"}
                    autoCapitalize="none"
                    keyboardType="email-address"
                  />
                  <View style={styles.rowActions}>
                    <AppButton label="Send" compact onPress={() => sendResend(link)} loading={resendMut.isPending} />
                    <AppButton label="Cancel" compact variant="outline" onPress={() => setResendId(null)} />
                  </View>
                </View>
              ) : active ? (
                <View style={styles.rowActions}>
                  {canResend ? (
                    <AppButton label="Resend" compact variant="outline" onPress={() => openResend(link)} />
                  ) : null}
                  <AppButton
                    label="Revoke"
                    compact
                    variant="outline"
                    onPress={() => confirmRevoke(link)}
                    loading={revokeMut.isPending && revokeMut.variables === link.id}
                  />
                </View>
              ) : null}
            </AppCard>
          );
        })
      )}
    </View>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active ? styles.chipActive : null]}>
      <Text style={[styles.chipText, active ? styles.chipTextActive : null]}>{label}</Text>
    </Pressable>
  );
}

function StatusBadge({ link }: { link: ClientPaymentLink }) {
  const label = link.paid
    ? `Paid${link.paidAt ? ` · ${formatDateDisplay(link.paidAt)}` : ""}`
    : link.status.charAt(0).toUpperCase() + link.status.slice(1);
  const color = link.paid
    ? theme.colors.success
    : link.status === "active"
      ? theme.colors.primary
      : theme.colors.textSecondary;
  return (
    <View style={[styles.badge, { borderColor: color }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(1)
  },
  subTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.text,
    marginTop: theme.spacing(3),
    marginBottom: theme.spacing(1)
  },
  hint: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(2)
  },
  emptyText: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    marginBottom: theme.spacing(2)
  },
  card: {
    marginBottom: theme.spacing(2)
  },
  resultCard: {
    marginBottom: theme.spacing(2),
    backgroundColor: "#ECFDF5"
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(0.5)
  },
  flex: {
    flex: 1
  },
  amount: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.text
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.spacing(1)
  },
  meta: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(0.5)
  },
  metaSmall: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(0.5)
  },
  okText: {
    fontSize: 13,
    color: theme.colors.success,
    marginBottom: theme.spacing(0.5)
  },
  warnText: {
    fontSize: 13,
    color: "#92400E",
    marginBottom: theme.spacing(0.5)
  },
  errorText: {
    fontSize: 13,
    color: theme.colors.error,
    marginBottom: theme.spacing(1)
  },
  linkText: {
    fontSize: 12,
    color: theme.colors.text,
    marginVertical: theme.spacing(1)
  },
  btnGap: {
    marginTop: theme.spacing(2)
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing(1),
    marginBottom: theme.spacing(2)
  },
  chip: {
    paddingHorizontal: theme.spacing(2),
    paddingVertical: theme.spacing(1),
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface
  },
  chipActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primary
  },
  chipText: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.text
  },
  chipTextActive: {
    color: "#FFFFFF"
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2)
  },
  switchText: {
    flex: 1
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.text
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: theme.spacing(1),
    marginVertical: theme.spacing(0.5)
  },
  badge: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: theme.spacing(1.5),
    paddingVertical: 2
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "700"
  },
  resendBox: {
    marginTop: theme.spacing(2)
  },
  rowActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing(1),
    marginTop: theme.spacing(2)
  }
});
