import React, { useEffect, useMemo, useRef, useState } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { useAppTheme } from "@hooks/useAppTheme";
import { useAppToast } from "@hooks/useAppToast";
import { useAuth } from "@hooks/useAuth";
import { usePermissions } from "@hooks/usePermissions";
import {
  acceptLeadOffer,
  declineLeadOffer,
  expireLeadOffer,
  getMyPendingLeadOffer
} from "@api/salesApi";
import { getApiErrorMessage } from "@api/client";

const POLL_MS = 2000;

function remainingFromExpires(expiresAt?: string): number {
  if (!expiresAt) return 0;
  const t = new Date(expiresAt).getTime();
  if (Number.isNaN(t)) return 0;
  return Math.max(0, Math.ceil((t - Date.now()) / 1000));
}

function isOfferGone(err: unknown): boolean {
  if (!(err instanceof AxiosError)) return false;
  return err.response?.data?.code === "OFFER_NO_LONGER_PENDING" || err.response?.status === 409;
}

function formatSource(source?: string): string {
  if (!source) return "—";
  if (source === "indiamart") return "IndiaMART";
  if (source === "tradeindia") return "TradeIndia";
  return source
    .split("_")
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export const LeadOfferAcceptOverlay: React.FC = () => {
  const { user } = useAuth();
  const { canViewLeads } = usePermissions();
  const { theme } = useAppTheme();
  const toast = useAppToast();
  const qc = useQueryClient();
  const [tick, setTick] = useState(0);
  const expireOnceRef = useRef("");

  const enabled = Boolean(user) && canViewLeads;

  const { data: offer } = useQuery({
    queryKey: ["sales", "my-pending-offer"],
    queryFn: getMyPendingLeadOffer,
    enabled,
    refetchInterval: POLL_MS,
    refetchOnWindowFocus: true,
    staleTime: 0
  });

  const remaining = useMemo(
    () => remainingFromExpires(offer?.expiresAt),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tick drives countdown
    [offer?.expiresAt, offer?.offerId, tick]
  );

  useEffect(() => {
    if (!offer?.offerId) return undefined;
    const id = setInterval(() => setTick(n => n + 1), 250);
    return () => clearInterval(id);
  }, [offer?.offerId]);

  const acceptMut = useMutation({
    mutationFn: acceptLeadOffer,
    onSuccess: () => {
      toast.success("Lead accepted");
      void qc.invalidateQueries({ queryKey: ["sales", "my-pending-offer"] });
    },
    onError: (err: unknown) => {
      if (isOfferGone(err)) {
        void qc.invalidateQueries({ queryKey: ["sales", "my-pending-offer"] });
        return;
      }
      toast.error(getApiErrorMessage(err, "Could not accept this lead."));
    }
  });

  const declineMut = useMutation({
    mutationFn: declineLeadOffer,
    onSuccess: () => {
      toast.success("Lead passed to the next person");
      void qc.invalidateQueries({ queryKey: ["sales", "my-pending-offer"] });
    },
    onError: (err: unknown) => {
      if (isOfferGone(err)) {
        void qc.invalidateQueries({ queryKey: ["sales", "my-pending-offer"] });
        return;
      }
      toast.error(getApiErrorMessage(err, "Could not decline this lead."));
    }
  });

  useEffect(() => {
    if (!offer?.offerId || remaining > 0) return;
    if (expireOnceRef.current === offer.offerId) return;
    expireOnceRef.current = offer.offerId;
    void expireLeadOffer(offer.offerId)
      .catch(() => {
        if (expireOnceRef.current === offer.offerId) expireOnceRef.current = "";
      })
      .finally(() => {
        void qc.invalidateQueries({ queryKey: ["sales", "my-pending-offer"] });
      });
  }, [offer?.offerId, remaining, qc]);

  const busy = acceptMut.isPending || declineMut.isPending;
  const open = Boolean(enabled && offer?.offerId);
  const lead = offer?.lead;

  return (
    <Modal visible={open} animationType="fade" transparent statusBarTranslucent>
      <View style={styles.backdrop}>
        <AppCard style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.title, { color: theme.colors.text }]}>New lead offer</Text>
          <Text style={[styles.sub, { color: theme.colors.textSecondary }]}>
            Accept now or this lead moves to the next sales person.
          </Text>
          <View style={[styles.timer, { backgroundColor: theme.colors.pastelOrange }]}>
            <Text style={styles.timerLabel}>Time remaining</Text>
            <Text style={styles.timerValue}>{remaining}s</Text>
          </View>
          <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Company</Text>
          <Text style={[styles.value, { color: theme.colors.text }]}>{lead?.companyName || "—"}</Text>
          <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Contact</Text>
          <Text style={[styles.value, { color: theme.colors.text }]}>{lead?.contactName || "—"}</Text>
          <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Phone</Text>
          <Text style={[styles.value, { color: theme.colors.text }]}>{lead?.phone || "—"}</Text>
          <Text style={[styles.label, { color: theme.colors.textSecondary }]}>Source</Text>
          <Text style={[styles.value, { color: theme.colors.text }]}>{formatSource(lead?.source)}</Text>
          <View style={styles.actions}>
            <AppButton
              label="Decline"
              variant="outline"
              disabled={busy}
              onPress={() => offer?.offerId && declineMut.mutate(offer.offerId)}
            />
            <AppButton
              label="Accept lead"
              disabled={busy}
              loading={acceptMut.isPending}
              onPress={() => offer?.offerId && acceptMut.mutate(offer.offerId)}
            />
          </View>
        </AppCard>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    justifyContent: "center",
    padding: 20
  },
  card: {
    padding: 18
  },
  title: {
    fontSize: 18,
    fontWeight: "700"
  },
  sub: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 18
  },
  timer: {
    marginTop: 14,
    marginBottom: 12,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center"
  },
  timerLabel: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    color: "#92400E"
  },
  timerValue: {
    marginTop: 4,
    fontSize: 32,
    fontWeight: "800",
    color: "#78350F",
    fontVariant: ["tabular-nums"]
  },
  label: {
    marginTop: 8,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4
  },
  value: {
    marginTop: 2,
    fontSize: 15,
    fontWeight: "600"
  },
  actions: {
    marginTop: 18,
    gap: 10
  }
});
