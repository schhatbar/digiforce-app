import React from "react";
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle
} from "react-native";
import { useAppTheme } from "@hooks/useAppTheme";

interface ClaySurfaceProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  backgroundColor?: string;
  radius?: number;
  padding?: number;
  /** When set, wraps content in Pressable with clay scale press feedback */
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityRole?: "button" | "link" | "none";
}

/**
 * Inflated claymorphism surface — soft dual depth (drop shadow + light top edge).
 * Prefer this on Home; do not replace AppCard globally.
 */
export const ClaySurface: React.FC<ClaySurfaceProps> = ({
  children,
  style,
  contentStyle,
  backgroundColor,
  radius,
  padding,
  onPress,
  disabled = false,
  accessibilityLabel,
  accessibilityRole = "button"
}) => {
  const { theme } = useAppTheme();
  const resolvedRadius = radius ?? theme.radius.xl;
  const resolvedBg = backgroundColor ?? theme.colors.surface;

  const surfaceStyle: StyleProp<ViewStyle> = [
    styles.surface,
    {
      backgroundColor: resolvedBg,
      borderRadius: resolvedRadius,
      padding: padding ?? theme.spacing(3),
      borderColor: theme.colors.clayHighlight,
      ...theme.shadow.clay
    },
    contentStyle
  ];

  if (onPress == null) {
    return <View style={[surfaceStyle, style]}>{children}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        surfaceStyle,
        style,
        pressed && !disabled && styles.pressed
      ]}
    >
      {children}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  surface: {
    borderTopWidth: 1.5,
    borderLeftWidth: 0.5,
    borderRightWidth: 0.5,
    borderBottomWidth: 0,
    overflow: "hidden"
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.94
  }
});
