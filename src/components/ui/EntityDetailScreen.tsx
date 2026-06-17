import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { AppCard } from "@components/ui/AppCard";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { EmptyState } from "@components/ui/EmptyState";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import { theme } from "@theme/theme";

export interface DetailField {
  label: string;
  value?: string | null;
}

interface EntityDetailScreenProps {
  title: string;
  subtitle?: string;
  fields: DetailField[];
  isLoading?: boolean;
  errorMessage?: string;
  actions?: React.ReactNode;
}

export const EntityDetailScreen: React.FC<EntityDetailScreenProps> = ({
  title,
  subtitle,
  fields,
  isLoading,
  errorMessage,
  actions
}) => {
  const { insets } = useLayoutInsets();

  if (isLoading) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  if (errorMessage != null && errorMessage !== "") {
    return (
      <ScreenLayout>
        <EmptyState title="Could not load" message={errorMessage} />
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout variant="content">
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
        <ScreenHeader title={title} subtitle={subtitle} />
        <AppCard>
          {fields.map(field => (
            <View key={field.label} style={styles.field}>
              <Text style={styles.label}>{field.label}</Text>
              <Text style={styles.value}>{field.value?.trim() ? field.value : "—"}</Text>
            </View>
          ))}
        </AppCard>
        {actions}
      </ScrollView>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing(3)
  },
  field: {
    marginBottom: theme.spacing(3)
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    textTransform: "uppercase",
    marginBottom: theme.spacing(0.5)
  },
  value: {
    fontSize: 16,
    color: theme.colors.text,
    lineHeight: 22
  }
});
