import { Platform } from "react-native";
import { useNavigationState } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const TAB_ROOT_ROUTE = "Main";
const TAB_BAR_CONTENT_HEIGHT = 56;
const SCROLL_GUTTER = 16;
const FAB_SIZE = 56;
/** Gap between FAB and bottom safe area (stack screens have no tab bar). */
const FAB_BOTTOM_MARGIN = 12;

export type ScrollBottomMode = "stack" | "tabBar";

export function useLayoutInsets() {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === "android" ? 8 : 0);
  const tabBarHeight = TAB_BAR_CONTENT_HEIGHT + bottomInset + 8;
  /** Stack / pushed screens — sit just above home indicator. */
  const fabBottom = bottomInset + FAB_BOTTOM_MARGIN;
  const listBottomPadding = fabBottom + FAB_SIZE + FAB_BOTTOM_MARGIN;
  const scrollBottomPadding = bottomInset + SCROLL_GUTTER;
  const tabScrollBottomPadding = tabBarHeight + SCROLL_GUTTER;

  return {
    insets,
    topInset: insets.top,
    bottomInset,
    tabBarHeight,
    fabBottom,
    listBottomPadding,
    scrollBottomPadding,
    tabScrollBottomPadding
  };
}

/** Tab roots show the bottom tab bar; pushed stack screens do not. */
export function useScrollBottomMode(): ScrollBottomMode {
  const isTabScene = useNavigationState(state => {
    if (state == null) return false;
    const route = state.routes[state.index];
    return route?.name === TAB_ROOT_ROUTE;
  });
  return isTabScene ? "tabBar" : "stack";
}

export function resolveScrollBottomPadding(
  mode: ScrollBottomMode,
  layout: ReturnType<typeof useLayoutInsets>
): number {
  return mode === "tabBar" ? layout.tabScrollBottomPadding : layout.scrollBottomPadding;
}

export function useNavigationBottomPadding(options?: {
  fab?: boolean;
  extra?: number;
  mode?: ScrollBottomMode;
}): number {
  const layout = useLayoutInsets();
  const detectedMode = useScrollBottomMode();
  const mode = options?.mode ?? detectedMode;
  const base = options?.fab
    ? layout.listBottomPadding
    : resolveScrollBottomPadding(mode, layout);
  return base + (options?.extra ?? 0);
}

/** Bottom sheet / dropdown modals — clears tab bar on tab roots, home indicator on stack screens. */
export function useBottomSheetBottomPadding(extra = SCROLL_GUTTER): number {
  const layout = useLayoutInsets();
  const mode = useScrollBottomMode();
  return resolveScrollBottomPadding(mode, layout) + extra;
}
