import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@theme/theme";
import type { LeadBookingStatus } from "@api/salesApi";

interface BookingBlockedBannerProps {
  status: LeadBookingStatus;
  onOpenLead?: (leadId: string) => void;
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString();
}

export const BookingBlockedBanner: React.FC<BookingBlockedBannerProps> = ({
  status,
  onOpenLead
}) => {
  if (!status.blocked) return null;

  return (
    <View style={styles.box}>
      <View style={styles.header}>
        <Ionicons name="alert-circle" size={20} color="#B45309" />
        <Text style={styles.title}>Update overdue follow-ups first</Text>
      </View>
      <Text style={styles.body}>
        Set follow-up dates to today or later before booking a new call or meeting.
      </Text>
      {status.overdueLeads.map(item => (
        <Pressable
          key={item.id}
          style={styles.row}
          onPress={() => onOpenLead?.(item.id)}
          disabled={!onOpenLead}
        >
          <Text style={styles.rowText}>
            {item.companyName} · follow-up {formatDate(item.followUpAt)}
          </Text>
          {onOpenLead ? <Ionicons name="chevron-forward" size={16} color="#92400E" /> : null}
        </Pressable>
      ))}
      {status.overdueFollowUps.map(item => (
        <Pressable
          key={item.id}
          style={styles.row}
          onPress={() => item.leadId && onOpenLead?.(item.leadId)}
          disabled={!onOpenLead || !item.leadId}
        >
          <Text style={styles.rowText}>Follow-up task · due {formatDate(item.dueAt)}</Text>
          {onOpenLead && item.leadId ? (
            <Ionicons name="chevron-forward" size={16} color="#92400E" />
          ) : null}
        </Pressable>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    marginHorizontal: theme.spacing(3),
    marginBottom: theme.spacing(2),
    padding: theme.spacing(3),
    borderRadius: 12,
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FDE68A"
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(1)
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
    color: "#92400E"
  },
  body: {
    fontSize: 13,
    lineHeight: 18,
    color: "#92400E",
    marginBottom: theme.spacing(2)
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: theme.spacing(1)
  },
  rowText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: "#78350F"
  }
});
