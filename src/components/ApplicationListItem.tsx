import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AppCard } from "@components/ui/AppCard";
import { StatusChip } from "@components/ui/StatusChip";
import { Avatar } from "@components/ui/Avatar";
import { theme } from "@theme/theme";
import type { Application } from "@types/domain";

interface ApplicationListItemProps {
  application: Application;
  onPress: () => void;
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    if (diff < 86400000) return "Today";
    if (diff < 172800000) return "Yesterday";
    return d.toLocaleDateString();
  } catch {
    return "";
  }
}

export const ApplicationListItem: React.FC<ApplicationListItemProps> = ({
  application,
  onPress
}) => {
  const { candidate, job, stage, updatedAt, owner } = application;
  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      <AppCard>
        <View style={styles.row}>
          <Avatar
            name={candidate.name}
            avatarUrl={candidate.avatarUrl}
            size={44}
          />
          <View style={styles.content}>
            <Text style={styles.name} numberOfLines={1}>
              {candidate.name}
            </Text>
            <Text style={styles.job} numberOfLines={1}>
              {job.title}
            </Text>
            <View style={styles.footer}>
              <StatusChip stage={stage} />
              <Text style={styles.date}>
                {formatDate(updatedAt)}
              </Text>
            </View>
            {owner != null ? (
              <Text style={styles.owner} numberOfLines={1}>
                {owner.name}
              </Text>
            ) : null}
          </View>
        </View>
      </AppCard>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start"
  },
  content: {
    flex: 1,
    marginLeft: theme.spacing(3)
  },
  name: {
    fontSize: 16,
    fontWeight: "600",
    color: theme.colors.text,
    marginBottom: theme.spacing(1)
  },
  job: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(2)
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: theme.spacing(2)
  },
  date: {
    fontSize: 12,
    color: theme.colors.textSecondary
  },
  owner: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing(1)
  }
});
