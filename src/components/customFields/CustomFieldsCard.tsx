import React, { useMemo } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { listCustomFields, type CustomFieldEntity } from "@api/customFieldsApi";
import { listTaskPeople } from "@api/tasksApi";
import { AppCard } from "@components/ui/AppCard";
import { LabelValueRow } from "@components/ui/LabelValueRow";
import { customFieldRows } from "@utils/customFieldFormat";
import { theme } from "@theme/theme";

interface CustomFieldsCardProps {
  /** Record type, e.g. "lead" or "sales_order". */
  entity: CustomFieldEntity;
  /** The record's `customFields` as the API returns it. */
  values?: Record<string, unknown> | null;
  title?: string;
  style?: StyleProp<ViewStyle>;
  /** Render rows only (inside a card the screen already has). */
  bare?: boolean;
  /** Wrap the rows in the screen's own section style (used only when there is something to show). */
  container?: (body: React.ReactNode, title: string) => React.ReactElement;
}

/** Five minutes: field settings change rarely, and every detail screen asks for them. */
const FIELDS_STALE_MS = 5 * 60 * 1000;

function linkFor(type: string, text: string): string | null {
  if (type === "phone") return `tel:${text.replace(/[^\d+]/g, "")}`;
  if (type === "email") return `mailto:${text}`;
  if (type === "url") return /^https?:\/\//i.test(text) ? text : `https://${text}`;
  return null;
}

/**
 * The company's own fields on a record, read-only (edited on the web). Shows only filled-in fields,
 * grouped by their section; renders nothing when there are none or the person may not read them.
 */
export const CustomFieldsCard: React.FC<CustomFieldsCardProps> = ({ entity, values, title = "More details", style, bare = false, container }) => {
  const hasValues = values != null && typeof values === "object" && Object.keys(values).length > 0;
  const { data: fields = [] } = useQuery({
    queryKey: ["customFields", entity],
    queryFn: () => listCustomFields(entity),
    enabled: hasValues,
    staleTime: FIELDS_STALE_MS,
    retry: false
  });
  const wantsPeople = fields.some(f => f.type === "user" && values?.[f.key]);
  const { data: people = [] } = useQuery({
    queryKey: ["customFields", "people"],
    queryFn: listTaskPeople,
    enabled: wantsPeople,
    staleTime: FIELDS_STALE_MS,
    retry: false
  });
  const groups = useMemo(
    () => customFieldRows(fields, values, Object.fromEntries(people.map(p => [p.id, p.name]))),
    [fields, values, people]
  );
  if (!groups.length) return null;

  const body = groups.map(g => (
    <View key={g.section || "_"}>
      {g.section ? <Text style={styles.section}>{g.section}</Text> : null}
      {g.rows.map((r, i) => {
        const link = linkFor(r.type, r.text);
        return (
          <LabelValueRow
            key={r.key}
            label={r.label}
            value={r.text}
            isLast={i === g.rows.length - 1}
            onValuePress={link ? () => void Linking.openURL(link) : undefined}
          />
        );
      })}
    </View>
  ));
  if (container) return container(body, title);
  if (bare) return <View style={style}>{body}</View>;
  return (
    <AppCard style={style}>
      <Text style={styles.title}>{title}</Text>
      {body}
    </AppCard>
  );
};

const styles = StyleSheet.create({
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.text,
    marginBottom: theme.spacing(2)
  },
  section: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginTop: theme.spacing(2),
    marginBottom: theme.spacing(1)
  }
});
