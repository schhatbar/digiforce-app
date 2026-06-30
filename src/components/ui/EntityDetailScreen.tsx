import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { AppCard } from "@components/ui/AppCard";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { EmptyState } from "@components/ui/EmptyState";
import { displayText } from "@utils/displayValue";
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
      <ScreenScrollView contentContainerStyle={styles.content}>
        <ScreenHeader title={title} subtitle={subtitle} />
        <AppCard>
          {fields.map(field => (
            <View key={field.label} style={styles.field}>
              <Text style={styles.label}>{field.label}</Text>
              <Text style={styles.value}>{displayText(field.value)}</Text>
            </View>
          ))}
        </AppCard>
        {actions}
      </ScreenScrollView>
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
