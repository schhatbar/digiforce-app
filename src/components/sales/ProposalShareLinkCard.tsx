import React, { useState } from "react";
import { Linking, Share, StyleSheet, Text, View } from "react-native";
import { AppButton } from "@components/ui/AppButton";
import { AppCard } from "@components/ui/AppCard";
import { useAppToast } from "@hooks/useAppToast";
import { theme } from "@theme/theme";
import { resolveProposalShareUrl, type ProposalShareSource } from "@utils/proposalShareUrl";

type Props = {
  proposal: ProposalShareSource & { clientSnapshot?: { company?: string }; title?: string };
  compact?: boolean;
};

/**
 * Share / open the client proposal link (`…/p/{token}`).
 * URL is selectable so the user can long-press to copy.
 */
export function ProposalShareLinkCard({ proposal, compact = false }: Props) {
  const toast = useAppToast();
  const [busy, setBusy] = useState(false);
  const url = resolveProposalShareUrl(proposal);

  if (!url) {
    return (
      <AppCard style={styles.card}>
        <Text style={styles.hint}>Send the proposal once to get a sharable client link.</Text>
      </AppCard>
    );
  }

  const share = async () => {
    setBusy(true);
    try {
      await Share.share({
        message: `View your Digitological proposal:\n${url}`,
        url,
        title: proposal?.title || proposal?.clientSnapshot?.company || "Proposal"
      });
    } catch {
      toast.error("Could not share link");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppCard style={styles.card}>
      {!compact ? (
        <>
          <Text style={styles.title}>Sharable client link</Text>
          <Text style={styles.url} selectable>
            {url}
          </Text>
          <Text style={styles.hint}>Long-press the link to copy, or use Share below.</Text>
        </>
      ) : (
        <Text style={styles.title}>Sharable client link</Text>
      )}
      <View style={styles.row}>
        <AppButton label="Share link" variant="outline" onPress={() => void share()} loading={busy} style={styles.btn} />
        <AppButton label="Open" onPress={() => void Linking.openURL(url)} style={styles.btn} />
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: theme.spacing(2)
  },
  title: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.text
  },
  url: {
    fontSize: 12,
    fontFamily: "monospace",
    color: theme.colors.primary,
    lineHeight: 18
  },
  hint: {
    fontSize: 12,
    color: theme.colors.textSecondary
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing(2)
  },
  btn: {
    flexGrow: 1,
    minWidth: 100
  }
});
