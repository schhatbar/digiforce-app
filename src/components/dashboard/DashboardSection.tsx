import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { AppCard } from "@components/ui/AppCard";
import { displayText } from "@utils/displayValue";
import { theme } from "@theme/theme";

interface DashboardSectionProps {
  title: string;
  description?: string;
  accentColor?: string;
  children: React.ReactNode;
}

export const DashboardSection: React.FC<DashboardSectionProps> = ({
  title,
  description,
  accentColor,
  children
}) => (
  <AppCard
    style={[
      styles.card,
      accentColor != null ? { borderLeftWidth: 4, borderLeftColor: accentColor } : null
    ]}
  >
    <View style={styles.titleRow}>
      {accentColor != null ? (
        <View style={[styles.titleDot, { backgroundColor: accentColor }]} />
      ) : null}
      <Text style={styles.title}>{title}</Text>
    </View>
    {description ? <Text style={styles.description}>{description}</Text> : null}
    {children}
  </AppCard>
);

interface MiniStatProps {
  label: string;
  value: number | string;
  accentColor?: string;
  valueColor?: string;
}

export const MiniStat: React.FC<MiniStatProps> = ({ label, value, accentColor, valueColor }) => (
  <View
    style={[
      styles.miniStat,
      accentColor != null
        ? {
            borderLeftWidth: 4,
            borderLeftColor: accentColor,
            backgroundColor: `${accentColor}0D`
          }
        : null
    ]}
  >
    <Text style={styles.miniLabel}>{label}</Text>
    <Text style={[styles.miniValue, valueColor != null ? { color: valueColor } : null]}>
      {displayText(value, "0")}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  card: {
    marginBottom: theme.spacing(3)
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(1.5),
    marginBottom: theme.spacing(1)
  },
  titleDot: {
    width: 8,
    height: 8,
    borderRadius: 4
  },
  title: {
    fontSize: 17,
    fontWeight: "700",
    color: theme.colors.text,
    flex: 1
  },
  description: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing(3)
  },
  miniStat: {
    flexGrow: 1,
    flexShrink: 0,
    flexBasis: "47%",
    backgroundColor: theme.colors.background,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: theme.spacing(2),
    paddingHorizontal: theme.spacing(2)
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
