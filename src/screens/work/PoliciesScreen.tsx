import React, { useEffect, useState } from "react";
import { Linking, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { getApiErrorMessage } from "@api/client";
import { fetchPolicies, fetchPolicyDownloadUrl, type PolicyListItem } from "@api/policiesApi";
import { AppTextInput } from "@components/ui/AppTextInput";
import { EmptyState } from "@components/ui/EmptyState";
import { ErrorState } from "@components/ui/ErrorState";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { ScreenScrollView } from "@components/ui/ScreenScrollView";
import { useAppToast } from "@hooks/useAppToast";
import { useAppTheme } from "@hooks/useAppTheme";
import { usePermissions } from "@hooks/usePermissions";

function formatUploaded(value?: string) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
}

export const PoliciesScreen: React.FC = () => {
  const toast = useAppToast();
  const { theme } = useAppTheme();
  const { canAny } = usePermissions();
  const allowed = canAny([
    "policies.view",
    "policies.create",
    "policies.update",
    "policies.replace",
    "policies.opens.view",
    "policies.delete",
    "policies.manage"
  ]);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [openingId, setOpeningId] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data, isLoading, isError, isRefetching, refetch } = useQuery({
    queryKey: ["policies", query],
    queryFn: () => fetchPolicies(query),
    enabled: allowed
  });

  const openPolicy = async (policy: PolicyListItem) => {
    setOpeningId(policy.id);
    try {
      const url = await fetchPolicyDownloadUrl(policy.id);
      await Linking.openURL(url);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Could not open this policy."));
    } finally {
      setOpeningId(null);
    }
  };

  if (!allowed) {
    return (
      <ScreenLayout>
        <ScreenHeader title="Policies" subtitle="Work" icon="document-text-outline" />
        <EmptyState title="No access" message="You need policies.view permission to open company policies." />
      </ScreenLayout>
    );
  }

  const policies = data ?? [];

  return (
    <ScreenLayout>
      <ScreenHeader title="Policies" subtitle="Company and department documents" icon="document-text-outline" />
      <ScreenScrollView
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
        contentContainerStyle={styles.content}
      >
        <AppTextInput
          label="Search"
          value={search}
          onChangeText={setSearch}
          placeholder="Search by title"
          autoCapitalize="none"
          autoCorrect={false}
        />
        {isLoading && !data ? <LoadingSpinner /> : null}
        {isError && !data ? (
          <ErrorState message="Could not load policies." onRetry={() => void refetch()} />
        ) : null}
        {!isLoading && !isError && policies.length === 0 ? (
          <EmptyState title="No policies" message="Nothing matches this search, or none have been published for you." />
        ) : null}
        {policies.map(policy => {
          const uploaded = formatUploaded(policy.createdAt);
          const busy = openingId === policy.id;
          return (
            <Pressable
              key={policy.id}
              onPress={() => void openPolicy(policy)}
              disabled={busy}
              style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
              accessibilityRole="button"
              accessibilityLabel={`Open ${policy.title}`}
            >
              <View style={styles.cardBody}>
                <Text style={[styles.title, { color: theme.colors.primary }]}>{policy.title}</Text>
                {uploaded ? (
                  <Text style={[styles.meta, { color: theme.colors.textSecondary }]}>{uploaded}</Text>
                ) : null}
              </View>
              {busy ? (
                <Ionicons name="hourglass-outline" size={20} color={theme.colors.primary} />
              ) : null}
            </Pressable>
          );
        })}
      </ScreenScrollView>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  content: {
    padding: 16,
    gap: 12,
    paddingBottom: 32
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    padding: 14
  },
  cardBody: {
    flex: 1,
    gap: 4
  },
  title: {
    fontSize: 16,
    fontWeight: "700"
  },
  meta: {
    fontSize: 13
  }
});
