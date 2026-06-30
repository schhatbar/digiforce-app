import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppCard } from "@components/ui/AppCard";
import { FormFieldStack } from "@components/ui/FormFieldStack";
import { theme } from "@theme/theme";

interface FormSectionProps {
  title: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  accentColor?: string;
  children: React.ReactNode;
  /** When false, children render without the field stack wrapper (e.g. custom chip rows). */
  stackFields?: boolean;
}

export const FormSection: React.FC<FormSectionProps> = ({
  title,
  subtitle,
  icon,
  accentColor = theme.colors.primary,
  children,
  stackFields = true
}) => (
  <View style={styles.section}>
    <View style={styles.header}>
      {icon != null ? (
        <View style={[styles.iconWrap, { backgroundColor: `${accentColor}14` }]}>
          <Ionicons name={icon} size={17} color={accentColor} />
        </View>
      ) : null}
      <View style={styles.headerText}>
        <Text style={styles.title}>{title}</Text>
        {subtitle != null && subtitle !== "" ? (
          <Text style={styles.subtitle}>{subtitle}</Text>
        ) : null}
      </View>
    </View>
    <AppCard
      style={[
        styles.card,
        { borderLeftWidth: 3, borderLeftColor: accentColor }
      ]}
    >
      {stackFields ? <FormFieldStack>{children}</FormFieldStack> : children}
    </AppCard>
  </View>
);

const styles = StyleSheet.create({
  section: {
    marginBottom: theme.spacing(3)
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2)
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center"
  },
  headerText: {
    flex: 1
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.text
  },
  subtitle: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 16,
    color: theme.colors.textSecondary
  },
  card: {
    paddingVertical: theme.spacing(3),
    paddingHorizontal: theme.spacing(3)
  }
});
