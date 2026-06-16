import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { AppCard } from "@components/ui/AppCard";
import { theme } from "@theme/theme";

interface DashboardSectionProps {
  title: string;
  description?: string;
  children: React.ReactNode;
}

export const DashboardSection: React.FC<DashboardSectionProps> = ({
  title,
  description,
  children
}) => (
  <AppCard style={styles.card}>
    <Text style={styles.title}>{title}</Text>
    {description ? <Text style={styles.description}>{description}</Text> : null}
    {children}
  </AppCard>
);

interface MiniStatProps {
  label: string;
  value: number | string;
}

export const MiniStat: React.FC<MiniStatProps> = ({ label, value }) => (
  <View style={styles.miniStat}>
    <Text style={styles.miniLabel}>{label}</Text>
    <Text style={styles.miniValue}>{value ?? 0}</Text>
  </View>
);

const styles = StyleSheet.create({
  card: {
    marginBottom: theme.spacing(3)
  },
  title: {
    fontSize: 17,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(1)
  },
  description: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(3)
  },
  miniStat: {
    flex: 1,
    minWidth: "30%",
    backgroundColor: theme.colors.background,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: theme.spacing(2),
    paddingHorizontal: theme.spacing(2),
    marginBottom: theme.spacing(2)
  },
  miniLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    textTransform: "uppercase"
  },
  miniValue: {
    marginTop: 4,
    fontSize: 20,
    fontWeight: "800",
    color: theme.colors.text
  }
});
