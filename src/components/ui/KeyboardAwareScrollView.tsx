import React, { createContext, useCallback, useContext, useMemo } from "react";
import { ScrollView, StyleSheet, type ScrollViewProps } from "react-native";
import { useKeyboardAwareScroll } from "@hooks/useKeyboardAwareScroll";
import {
  useNavigationBottomPadding,
  useScrollBottomMode,
  type ScrollBottomMode
} from "@hooks/useLayoutInsets";

type KeyboardAwareScrollContextValue = {
  onFieldFocus: (
    fieldRef: import("react-native").View | null,
    options?: { multiline?: boolean }
  ) => void;
};

const KeyboardAwareScrollContext = createContext<KeyboardAwareScrollContextValue | null>(
  null
);

export function useKeyboardAwareScrollContext(): KeyboardAwareScrollContextValue | null {
  return useContext(KeyboardAwareScrollContext);
}

interface KeyboardAwareScrollViewProps extends ScrollViewProps {
  children: React.ReactNode;
  /** Override auto-detected tab vs stack bottom clearance. */
  bottomMode?: ScrollBottomMode;
  /** Additional padding below navigation clearance. */
  bottomExtra?: number;
  /** Optional outer ref (e.g. scroll-to-top after save). */
  outerScrollRef?: React.RefObject<ScrollView | null>;
}

export const KeyboardAwareScrollView: React.FC<KeyboardAwareScrollViewProps> = ({
  children,
  contentContainerStyle,
  bottomMode,
  bottomExtra = 0,
  outerScrollRef,
  ...scrollProps
}) => {
  const detectedMode = useScrollBottomMode();
  const mode = bottomMode ?? detectedMode;
  const navigationBottomPadding = useNavigationBottomPadding({ extra: bottomExtra, mode });
  const { scrollRef, onFieldFocus, keyboardInset, scrollProps: keyboardScrollProps } =
    useKeyboardAwareScroll();

  const assignScrollRef = useCallback(
    (node: ScrollView | null) => {
      scrollRef.current = node;
      if (outerScrollRef != null) {
        outerScrollRef.current = node;
      }
    },
    [outerScrollRef, scrollRef]
  );

  const mergedContentStyle = useMemo(() => {
    const base = StyleSheet.flatten(contentContainerStyle) ?? {};
    const basePaddingBottom =
      typeof base.paddingBottom === "number" ? base.paddingBottom : 0;
    const paddingBottom = Math.max(basePaddingBottom, navigationBottomPadding);

    const withNavigation = [contentContainerStyle, { paddingBottom }];

    if (keyboardInset <= 0) {
      return withNavigation;
    }

    return [...withNavigation, { paddingBottom: paddingBottom + keyboardInset }];
  }, [contentContainerStyle, keyboardInset, navigationBottomPadding]);

  return (
    <KeyboardAwareScrollContext.Provider value={{ onFieldFocus }}>
      <ScrollView
        ref={assignScrollRef}
        {...keyboardScrollProps}
        {...scrollProps}
        contentContainerStyle={mergedContentStyle}
      >
        {children}
      </ScrollView>
    </KeyboardAwareScrollContext.Provider>
  );
};
