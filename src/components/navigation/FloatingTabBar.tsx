import React from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppTheme } from "@hooks/useAppTheme";
import { theme as staticTheme } from "@theme/theme";

/** Horizontal inset so the pill floats inward from screen edges */
export const FLOATING_TAB_BAR_SIDE_INSET = 16;
/** Gap between pill and home indicator / screen bottom */
export const FLOATING_TAB_BAR_BOTTOM_GAP = 10;
/** Inner content height of the pill (icons + labels + padding) */
export const FLOATING_TAB_BAR_PILL_HEIGHT = 64;

const TAB_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  HomeTab: "home-outline",
  SalesTab: "trending-up-outline",
  WorkTab: "briefcase-outline",
  HrTab: "people-outline",
  ProfileTab: "person-circle-outline"
};

const TAB_ICONS_ACTIVE: Record<string, keyof typeof Ionicons.glyphMap> = {
  HomeTab: "home",
  SalesTab: "trending-up",
  WorkTab: "briefcase",
  HrTab: "people",
  ProfileTab: "person-circle"
};

export function getFloatingTabBarTotalHeight(bottomInset: number): number {
  const safeBottom = Math.max(bottomInset, Platform.OS === "android" ? 8 : 0);
  return FLOATING_TAB_BAR_PILL_HEIGHT + FLOATING_TAB_BAR_BOTTOM_GAP + safeBottom;
}

export const FloatingTabBar: React.FC<BottomTabBarProps> = ({
  state,
  descriptors,
  navigation
}) => {
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();
  const bottomPad = Math.max(insets.bottom, Platform.OS === "android" ? 8 : 0);

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          paddingBottom: bottomPad + FLOATING_TAB_BAR_BOTTOM_GAP,
          paddingHorizontal: FLOATING_TAB_BAR_SIDE_INSET
        }
      ]}
    >
      <View
        style={[
          styles.pill,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border
          }
        ]}
        accessibilityRole="tablist"
      >
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const focused = state.index === index;
          const label =
            typeof options.tabBarLabel === "string"
              ? options.tabBarLabel
              : typeof options.title === "string"
                ? options.title
                : route.name;

          const color = focused ? theme.colors.primary : theme.colors.text;
          const iconName = focused
            ? (TAB_ICONS_ACTIVE[route.name] ?? "ellipse")
            : (TAB_ICONS[route.name] ?? "ellipse-outline");

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true
            });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: "tabLongPress",
              target: route.key
            });
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
              onPress={onPress}
              onLongPress={onLongPress}
              style={({ pressed }) => [
                styles.item,
                focused && {
                  borderColor: `${theme.colors.primary}66`,
                  backgroundColor: theme.colors.surface
                },
                pressed && styles.itemPressed
              ]}
            >
              <Ionicons name={iconName} size={22} color={color} />
              <Text
                style={[styles.label, { color }, focused && styles.labelActive]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

/** Invisible spacer matching floating bar height — used if measuring is needed later */
export const FloatingTabBarSpacer: React.FC<{ onLayout?: (e: LayoutChangeEvent) => void }> = ({
  onLayout
}) => {
  const insets = useSafeAreaInsets();
  return (
    <View
      onLayout={onLayout}
      style={{ height: getFloatingTabBarTotalHeight(insets.bottom) }}
      pointerEvents="none"
    />
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center"
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-evenly",
    width: "100%",
    minHeight: FLOATING_TAB_BAR_PILL_HEIGHT,
    paddingHorizontal: staticTheme.spacing(1.5),
    paddingVertical: staticTheme.spacing(1),
    borderRadius: staticTheme.radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: "#111827",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 10
  },
  item: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: staticTheme.spacing(1.5),
    paddingHorizontal: staticTheme.spacing(0.5),
    borderRadius: staticTheme.radius.pill,
    borderWidth: 1.5,
    borderColor: "transparent",
    gap: 2
  },
  itemPressed: {
    opacity: 0.85
  },
  label: {
    fontSize: 10,
    fontWeight: "500",
    textAlign: "center"
  },
  labelActive: {
    fontWeight: "700"
  }
});
