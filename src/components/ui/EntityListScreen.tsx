import React from "react";
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  TextInput,
  View
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { EmptyState } from "@components/ui/EmptyState";
import { ErrorState } from "@components/ui/ErrorState";
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { ScreenHeader } from "@components/ui/ScreenHeader";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { SimpleListRow } from "@components/ui/SimpleListRow";
import { useNavigationBottomPadding } from "@hooks/useLayoutInsets";
import type { ScrollBottomMode } from "@hooks/useLayoutInsets";
import { theme } from "@theme/theme";

export interface SimpleListItem {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
  status?: unknown;
}

interface EntityListScreenProps {
  title: string;
  subtitle?: string;
  icon?: string;
  items: SimpleListItem[];
  isLoading: boolean;
  isRefetching?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  onRefresh: () => void;
  onPressItem: (id: string) => void;
  emptyTitle?: string;
  emptyMessage?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  headerExtra?: React.ReactNode;
  /** Right end of the title row — use ListFilterButton for list filters. */
  headerRight?: React.ReactNode;
  /** Reserve space for a floating action button above the bottom edge. */
  hasFab?: boolean;
  bottomMode?: ScrollBottomMode;
  bottomExtra?: number;
}

export const EntityListScreen: React.FC<EntityListScreenProps> = ({
  title,
  subtitle,
  icon,
  items,
  isLoading,
  isRefetching = false,
  isError,
  errorMessage,
  onRetry,
  onRefresh,
  onPressItem,
  emptyTitle = "Nothing here yet",
  emptyMessage = "Check back later or adjust your filters.",
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search...",
  headerExtra,
  headerRight,
  hasFab = false,
  bottomMode,
  bottomExtra = 0
}) => {
  const listBottomPadding = useNavigationBottomPadding({
    fab: hasFab,
    extra: bottomExtra,
    mode: bottomMode
  });

  if (isLoading && items.length === 0) {
    return (
      <ScreenLayout edges={["top", "left", "right"]}>
        <LoadingSpinner />
      </ScreenLayout>
    );
  }

  if (isError && items.length === 0) {
    return (
      <ScreenLayout edges={["top", "left", "right"]}>
        <ErrorState
          message={errorMessage}
          onRetry={onRetry ?? onRefresh}
        />
      </ScreenLayout>
    );
  }

  return (
    <ScreenLayout>
      <View style={styles.container}>
        <ScreenHeader
          title={title}
          subtitle={subtitle}
          icon={icon as keyof typeof Ionicons.glyphMap | undefined}
          right={headerRight}
        />
        {headerExtra}
        {onSearchChange != null ? (
          <View style={styles.searchRow}>
            <Ionicons name="search" size={18} color={theme.colors.textSecondary} />
            <TextInput
              style={styles.searchInput}
              placeholder={searchPlaceholder}
              placeholderTextColor={theme.colors.textSecondary}
              value={searchValue}
              onChangeText={onSearchChange}
            />
          </View>
        ) : null}
        <FlatList
          data={items}
          keyExtractor={item => item.id}
          contentContainerStyle={[styles.list, { paddingBottom: listBottomPadding }]}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={onRefresh}
              tintColor={theme.colors.primary}
            />
          }
          renderItem={({ item }) => (
            <SimpleListRow
              title={item.title}
              subtitle={item.subtitle}
              meta={item.meta}
              status={item.status}
              onPress={() => onPressItem(item.id)}
            />
          )}
          ListEmptyComponent={<EmptyState title={emptyTitle} message={emptyMessage} />}
        />
      </View>
    </ScreenLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing(2),
    marginHorizontal: theme.spacing(3),
    marginTop: theme.spacing(2),
    paddingHorizontal: theme.spacing(3),
    paddingVertical: theme.spacing(2.5),
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.border,
    ...theme.shadow.card
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: theme.colors.text,
    paddingVertical: 0
  },
  list: {
    padding: theme.spacing(3),
    flexGrow: 1
  }
});
