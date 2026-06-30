import React, { useMemo } from "react";
import { ScrollView, StyleSheet, type ScrollViewProps } from "react-native";
import {
  useNavigationBottomPadding,
  useScrollBottomMode,
  type ScrollBottomMode
} from "@hooks/useLayoutInsets";

interface ScreenScrollViewProps extends ScrollViewProps {
  /** Override auto-detected tab vs stack bottom clearance. */
  bottomMode?: ScrollBottomMode;
  /** Additional padding below navigation clearance. */
  bottomExtra?: number;
}

/** ScrollView with bottom padding that clears the tab bar or home indicator. */
export const ScreenScrollView: React.FC<ScreenScrollViewProps> = ({
  bottomMode,
  bottomExtra = 0,
  contentContainerStyle,
  ...scrollProps
}) => {
  const detectedMode = useScrollBottomMode();
  const mode = bottomMode ?? detectedMode;
  const bottomPadding = useNavigationBottomPadding({ extra: bottomExtra, mode });

  const mergedContentStyle = useMemo(() => {
    const base = StyleSheet.flatten(contentContainerStyle) ?? {};
    const basePaddingBottom =
      typeof base.paddingBottom === "number" ? base.paddingBottom : 0;
    return [contentContainerStyle, { paddingBottom: Math.max(basePaddingBottom, bottomPadding) }];
  }, [contentContainerStyle, bottomPadding]);

  return <ScrollView {...scrollProps} contentContainerStyle={mergedContentStyle} />;
};
