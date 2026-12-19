import React from "react";
import { StyleSheet } from "react-native";
import { AppCard } from "@components/ui/AppCard";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { EmptyState } from "@components/ui/EmptyState";
import { LabelValueRow } from "@components/ui/LabelValueRow";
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
  /** Shown under the main card (e.g. the record's custom fields). */
  extra?: React.ReactNode;
}

export const EntityDetailScreen: React.FC<EntityDetailScreenProps> = ({
  title,
  subtitle,
  fields,
  isLoading,
  errorMessage,
  actions,
  extra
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
          {fields.map((field, index) => (
            <LabelValueRow
              key={field.label}
              label={field.label}
              value={displayText(field.value)}
              isLast={index === fields.length - 1}
            />
          ))}
        </AppCard>
        {extra}
        {actions}
      </ScreenScrollView>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: theme.spacing(3)
  }
});
