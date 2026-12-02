import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@theme/theme";
import type { BookingOverdueItem } from "@utils/bookingStatusUtils";
import { calendarDayKey, DEFAULT_APP_TIMEZONE } from "@utils/calendarDay";

interface BookingBlockedBannerProps {
  items: BookingOverdueItem[];
  onOpenLead?: (leadId: string) => void;
  onOpenClient?: (clientId: string) => void;
  /**
   * create — block new leads until overdue is cleared (default).
   * clearHint — on lead detail: other leads are overdue, but THIS lead can still be cleared.
   */
  variant?: "create" | "clearHint";
  /** Drop outer horizontal margin when the parent already pads (list header / inbox). */
  embedded?: boolean;
  /** Replaces the default explanation. Create lead uses this to name the assignee rule. */
  body?: string;
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const key = calendarDayKey(iso, DEFAULT_APP_TIMEZONE);
  if (key) {
    const [y, m, d] = key.split("-").map(Number);
    if (y && m && d) {
      return new Date(y, m - 1, d).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric"
      });
    }
  }
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

export const BookingBlockedBanner: React.FC<BookingBlockedBannerProps> = ({
  items,
  onOpenLead,
  onOpenClient,
  variant = "create",
  embedded = false,
  body: bodyOverride
}) => {
  const count = items.length;
  const title = useMemo(() => {
    if (count === 1) return "1 overdue follow-up needs attention";
    return `${count} overdue follow-ups need attention`;
  }, [count]);

  const body =
    bodyOverride ||
    (variant === "clearHint"
      ? "Open each overdue lead below and log an activity update (or Complete meeting in DigiForce). Clearing an overdue booked meeting is always allowed."
      : "Open each overdue lead and log an update or Complete meeting in DigiForce before creating a new lead or logging on a lead that is already current.");

  if (count === 0) return null;

  return (
    <View style={[styles.box, embedded && styles.boxEmbedded]}>
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Ionicons name="alert-circle" size={20} color="#B91C1C" />
        </View>
        <View style={styles.headerText}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.body}>{body}</Text>
        </View>
      </View>

      {items.map(item => {
        const canOpenLead = Boolean(item.leadId && onOpenLead);
        const canOpenClient = Boolean(!item.leadId && item.clientId && onOpenClient);
        const canOpen = canOpenLead || canOpenClient;
        return (
        <Pressable
          key={item.key}
          style={({ pressed }) => [styles.row, pressed && canOpen && styles.rowPressed]}
          onPress={() => {
            if (item.leadId) onOpenLead?.(item.leadId);
            else if (item.clientId) onOpenClient?.(item.clientId);
          }}
          disabled={!canOpen}
          accessibilityRole="button"
          accessibilityLabel={`Open overdue ${item.leadId ? "lead" : "client"} ${item.companyName}`}
        >
          <View style={styles.rowMain}>
            <Text style={styles.rowCompany} numberOfLines={1}>
              {item.companyName}
            </Text>
            <Text style={styles.rowMeta}>
              {item.source === "followUp" ? "Booked meeting" : "Lead"} · due{" "}
              {formatDate(item.followUpAt)}
            </Text>
          </View>
          {canOpen ? (
            <View style={styles.openBtn}>
              <Text style={styles.openBtnText}>Open</Text>
              <Ionicons name="chevron-forward" size={14} color="#B91C1C" />
            </View>
          ) : null}
        </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    marginHorizontal: theme.spacing(3),
    marginBottom: theme.spacing(2),
    padding: theme.spacing(3),
    borderRadius: 12,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA"
  },
  boxEmbedded: {
    marginHorizontal: 0
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2)
  },
  headerIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FEE2E2"
  },
  headerText: {
    flex: 1,
    minWidth: 0
  },
  title: {
    fontSize: 15,
    fontWeight: "800",
    color: "#991B1B"
  },
  body: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 18,
    color: "#B91C1C"
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(2),
    paddingVertical: theme.spacing(2),
    paddingHorizontal: theme.spacing(2),
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#FECACA",
    marginBottom: theme.spacing(1.5)
  },
  rowPressed: {
    opacity: 0.9,
    backgroundColor: "#FFF5F5"
  },
  rowMain: {
    flex: 1,
    minWidth: 0
  },
  rowCompany: {
    fontSize: 14,
    fontWeight: "800",
    color: theme.colors.text
  },
  rowMeta: {
    marginTop: 2,
    fontSize: 12,
    color: theme.colors.textSecondary
  },
  openBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: theme.spacing(2),
    paddingVertical: theme.spacing(1.5),
    borderRadius: 999,
    backgroundColor: "#FEE2E2"
  },
  openBtnText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#B91C1C"
  }
});
