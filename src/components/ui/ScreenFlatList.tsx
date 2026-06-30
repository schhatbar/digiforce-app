import React, { useMemo } from "react";
import {
  FlatList,
  StyleSheet,
  type FlatListProps,
  type StyleProp,
  type ViewStyle
} from "react-native";
import {
  useNavigationBottomPadding,
  useScrollBottomMode,
  type ScrollBottomMode
} from "@hooks/useLayoutInsets";

interface ScreenFlatListProps<T> extends FlatListProps<T> {
  /** Override auto-detected tab vs stack bottom clearance. */
  bottomMode?: ScrollBottomMode;
  /** Reserve space for a floating action button above the bottom edge. */
  hasFab?: boolean;
  /** Additional padding below navigation clearance. */
  bottomExtra?: number;
}

function mergeListContentPadding(
  contentContainerStyle: StyleProp<ViewStyle> | undefined,
  bottomPadding: number
): StyleProp<ViewStyle> {
  const base = StyleSheet.flatten(contentContainerStyle) ?? {};
  const basePaddingBottom =
    typeof base.paddingBottom === "number" ? base.paddingBottom : 0;
  return [contentContainerStyle, { paddingBottom: Math.max(basePaddingBottom, bottomPadding) }];
}

/** FlatList with bottom padding that clears the tab bar or home indicator. */
export function ScreenFlatList<T>({
  bottomMode,
  hasFab = false,
  bottomExtra = 0,
  contentContainerStyle,
  ...listProps
}: ScreenFlatListProps<T>) {
  const detectedMode = useScrollBottomMode();
  const mode = bottomMode ?? detectedMode;
  const bottomPadding = useNavigationBottomPadding({
    fab: hasFab,
    extra: bottomExtra,
    mode
  });

  const mergedContentStyle = useMemo(
    () => mergeListContentPadding(contentContainerStyle, bottomPadding),
    [contentContainerStyle, bottomPadding]
  );

  return <FlatList {...listProps} contentContainerStyle={mergedContentStyle} />;
}
