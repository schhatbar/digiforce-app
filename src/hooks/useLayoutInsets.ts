import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const TAB_BAR_CONTENT_HEIGHT = 56;

export function useLayoutInsets() {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === "android" ? 8 : 0);
  const tabBarHeight = TAB_BAR_CONTENT_HEIGHT + bottomInset + 8;
  const fabBottom = bottomInset + TAB_BAR_CONTENT_HEIGHT + 16;
  const listBottomPadding = fabBottom + 56;

  return {
    insets,
    topInset: insets.top,
    bottomInset,
    tabBarHeight,
    fabBottom,
    listBottomPadding
  };
}
