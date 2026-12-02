import React, { useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import type { HistoryFeedItem } from "@api/salesApi";
import { downloadFollowUpAttachment } from "@api/salesApi";
import { theme } from "@theme/theme";

function formatWhen(value?: string) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString();
  } catch {
    return String(value);
  }
}

function formatMoney(n?: number) {
  if (n == null || !Number.isFinite(Number(n))) return "—";
  return `₹${Number(n).toLocaleString("en-IN")}`;
}

function formatDiff(v: unknown) {
  if (v == null || v === "") return "—";
  if (typeof v === "object") {
    try {
      return JSON.stringify(v);
    } catch {
      return String(v);
    }
  }
  return String(v);
}

function HistoryRow({ item }: { item: HistoryFeedItem }) {
  const [open, setOpen] = useState(false);
  const hasDetails =
    Boolean(item.changes?.length) || Boolean(item.proposal) || Boolean(item.followUp);

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderText}>
          <Text style={styles.kind}>{String(item.kind || "lifecycle").replace(/_/g, " ")}</Text>
          <Text style={styles.summary}>{item.summary || item.action || "Update"}</Text>
          <Text style={styles.meta}>
            {formatWhen(item.occurredAt)}
            {item.actor?.name ? ` · ${item.actor.name}` : ""}
          </Text>
        </View>
        {hasDetails ? (
          <Pressable onPress={() => setOpen(v => !v)} hitSlop={8}>
            <Text style={styles.detailsBtn}>{open ? "Hide" : "Details"}</Text>
          </Pressable>
        ) : null}
      </View>

      {open && item.changes?.length ? (
        <View style={styles.detailsBlock}>
          {item.changes.map(c => (
            <Text key={c.field || c.label} style={styles.changeLine}>
              <Text style={styles.changeLabel}>{c.label || c.field}: </Text>
              {formatDiff(c.from)} → {formatDiff(c.to)}
            </Text>
          ))}
        </View>
      ) : null}

      {open && item.proposal ? (
        <View style={styles.detailsBlock}>
          <Text style={styles.changeLine}>
            Total {formatMoney(item.proposal.total)} · Subtotal {formatMoney(item.proposal.subtotal)}
            {item.proposal.tax != null ? ` · Tax ${formatMoney(item.proposal.tax)}` : ""}
          </Text>
          {(item.proposal.packageLines || []).map((line, idx) => (
            <Text key={`p-${idx}`} style={styles.changeLine}>
              {line.label} × {line.quantity} = {formatMoney(line.lineTotal)}
            </Text>
          ))}
          {(item.proposal.addonLines || []).map((line, idx) => (
            <Text key={`a-${idx}`} style={styles.changeLine}>
              {line.label} × {line.quantity} = {formatMoney(line.lineTotal)}
            </Text>
          ))}
        </View>
      ) : null}

      {open && item.followUp?.notes ? (
        <Text style={styles.changeLine}>{item.followUp.notes}</Text>
      ) : null}
      {open &&
      item.followUp?.dueAt &&
      (item.followUp.isBookedMeeting || item.followUp.type === "tbro") ? (
        <Text style={styles.changeLine}>
          {item.followUp.type === "tbro" ? "Reopen / discuss " : "Due "}
          {formatWhen(item.followUp.dueAt)}
        </Text>
      ) : null}
      {open && item.followUp?.tbroAt ? (
        <Text style={styles.changeLine}>TBRO {formatWhen(item.followUp.tbroAt)}</Text>
      ) : null}
      {open && item.followUp?.attachments?.length && item.followUp.id
        ? item.followUp.attachments.map(att => (
            <Pressable
              key={att.id}
              onPress={() => {
                void (async () => {
                  try {
                    const { url } = await downloadFollowUpAttachment(item.followUp!.id as string, att.id);
                    if (url) await Linking.openURL(url);
                  } catch {
                    /* toast lives on parent screens; keep silent here */
                  }
                })();
              }}
            >
              <Text style={styles.attachment}>{att.fileName}</Text>
            </Pressable>
          ))
        : null}
      {open && item.followUp?.startAddress ? (
        <Text style={styles.changeLine}>
          {item.followUp.visitStatus === "completed_on_site" ? "On site at " : "Started at "}
          {item.followUp.startAddress}
          {item.followUp.endDistanceMeters != null
            ? ` · ${Math.round(Number(item.followUp.endDistanceMeters))}m from start`
            : ""}
        </Text>
      ) : null}
    </View>
  );
}

export function EntityHistoryTimeline({
  items,
  isLoading,
  emptyMessage = "No history yet."
}: {
  items: HistoryFeedItem[];
  isLoading?: boolean;
  emptyMessage?: string;
}) {
  if (isLoading) {
    return <Text style={styles.empty}>Loading history…</Text>;
  }
  if (!items?.length) {
    return <Text style={styles.empty}>{emptyMessage}</Text>;
  }
  return (
    <View style={styles.list}>
      {items.map(item => (
        <HistoryRow key={item.id} item={item} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  empty: {
    color: theme.colors.textSecondary,
    fontSize: 14
  },
  card: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    padding: 12,
    backgroundColor: theme.colors.surface
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8
  },
  cardHeaderText: { flex: 1, gap: 2 },
  kind: {
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
    color: theme.colors.primary,
    letterSpacing: 0.4
  },
  summary: {
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.text
  },
  meta: {
    fontSize: 12,
    color: theme.colors.textSecondary
  },
  detailsBtn: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.primary
  },
  detailsBlock: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border,
    gap: 4
  },
  changeLine: {
    fontSize: 12,
    color: theme.colors.textSecondary
  },
  changeLabel: {
    fontWeight: "600",
    color: theme.colors.text
  },
  attachment: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.primary
  }
});
