import { Platform } from "react-native";
import { useNavigationState } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  FLOATING_TAB_BAR_BOTTOM_GAP,
  FLOATING_TAB_BAR_PILL_HEIGHT,
  getFloatingTabBarTotalHeight
} from "@components/navigation/FloatingTabBar";

const TAB_ROOT_ROUTE = "Main";
const SCROLL_GUTTER = 16;
const FAB_SIZE = 56;
/** Gap between FAB and bottom safe area (stack screens have no tab bar). */
const FAB_BOTTOM_MARGIN = 12;

export type ScrollBottomMode = "stack" | "tabBar";

export function useLayoutInsets() {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === "android" ? 8 : 0);
  const tabBarHeight = getFloatingTabBarTotalHeight(insets.bottom);
  /** Stack / pushed screens — sit just above home indicator. */
  const fabBottom = bottomInset + FAB_BOTTOM_MARGIN;
  const listBottomPadding = fabBottom + FAB_SIZE + FAB_BOTTOM_MARGIN;
  const scrollBottomPadding = bottomInset + SCROLL_GUTTER;
  const tabScrollBottomPadding = tabBarHeight + SCROLL_GUTTER + 8;

  return {
    insets,
    topInset: insets.top,
    bottomInset,
    tabBarHeight,
    /** Pill-only height (excludes safe area) — for docs / layout math */
    floatingTabPillHeight: FLOATING_TAB_BAR_PILL_HEIGHT + FLOATING_TAB_BAR_BOTTOM_GAP,
    fabBottom,
    listBottomPadding,
    scrollBottomPadding,
    tabScrollBottomPadding
  };
}

/** Tab roots show the bottom tab bar; pushed stack screens do not. */
export function useScrollBottomMode(): ScrollBottomMode {
  return useNavigationState(state => {
    if (state == null) return "stack";
    const route = state.routes[state.index];
    if (route == null) return "stack";

    // Called from a tab screen — local state is the tab navigator
    if (
      route.name === "HomeTab" ||
      route.name === "SalesTab" ||
      route.name === "WorkTab" ||
      route.name === "HrTab" ||
      route.name === "ProfileTab"
    ) {
      return "tabBar";
    }

    // Called from root stack — tab bar only while Main is the focused route
    if (route.name === TAB_ROOT_ROUTE) {
      return "tabBar";
    }

    return "stack";
  });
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
