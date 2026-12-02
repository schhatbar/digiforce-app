import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { AppCard } from "@components/ui/AppCard";
import { LabelValueRow } from "@components/ui/LabelValueRow";
import { theme } from "@theme/theme";

export interface ProfileField {
  label: string;
  value?: string | null;
  onValuePress?: () => void;
}

interface ProfileSectionCardProps {
  title: string;
  description?: string;
  icon: keyof typeof Ionicons.glyphMap;
  fields: ProfileField[];
}

export const ProfileSectionCard: React.FC<ProfileSectionCardProps> = ({
  title,
  description,
  icon,
  fields
}) => (
  <AppCard>
    <View style={styles.head}>
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={16} color={theme.colors.primaryDark} />
      </View>
      <View style={styles.headText}>
        <Text style={styles.title}>{title}</Text>
        {description ? <Text style={styles.description}>{description}</Text> : null}
      </View>
    </View>
    {fields.map((field, index) => (
      <LabelValueRow
        key={field.label}
        label={field.label}
        value={field.value}
        onValuePress={field.onValuePress}
        isLast={index === fields.length - 1}
      />
    ))}
  </AppCard>
);

const styles = StyleSheet.create({
  head: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.spacing(2),
    marginBottom: theme.spacing(1)
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.primaryLight
  },
  headText: { flex: 1 },
  title: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.text
  },
  description: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 16,
    color: theme.colors.textSecondary
  }
});
