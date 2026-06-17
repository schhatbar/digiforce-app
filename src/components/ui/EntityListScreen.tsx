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
import { LoadingSpinner } from "@components/ui/LoadingSpinner";
import { Ionicons } from "@expo/vector-icons";
import { ScreenLayout } from "@components/ui/ScreenLayout";
import { SimpleListRow } from "@components/ui/SimpleListRow";
import { useLayoutInsets } from "@hooks/useLayoutInsets";
import { theme } from "@theme/theme";

export interface SimpleListItem {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
}

interface EntityListScreenProps {
  title: string;
  subtitle?: string;
  icon?: string;
  items: SimpleListItem[];
  isLoading: boolean;
  isRefetching: boolean;
  onRefresh: () => void;
  onPressItem: (id: string) => void;
  emptyTitle?: string;
  emptyMessage?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  headerExtra?: React.ReactNode;
}

export const EntityListScreen: React.FC<EntityListScreenProps> = ({
  title,
  subtitle,
  icon,
  items,
  isLoading,
  isRefetching,
  onRefresh,
  onPressItem,
  emptyTitle = "Nothing here yet",
  emptyMessage = "Check back later or adjust your filters.",
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search...",
  headerExtra
}) => {
  const { listBottomPadding } = useLayoutInsets();

  if (isLoading && items.length === 0) {
    return (
      <ScreenLayout>
        <LoadingSpinner />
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
    paddingVertical: theme.spacing(2),
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: theme.colors.text,
    paddingVertical: 0
  },
  list: {
    padding: theme.spacing(3),
    flexGrow: 1
  }
});
