import React from "react";
import { StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";
import { useAppTheme } from "@hooks/useAppTheme";

interface ScreenSafeAreaProps {
  children: React.ReactNode;
  edges?: Edge[];
  style?: StyleProp<ViewStyle>;
}

/** Keeps screen content inside the device safe area (notch, status bar, home indicator). */
export const ScreenSafeArea: React.FC<ScreenSafeAreaProps> = ({
  children,
  edges = ["top", "right", "bottom", "left"],
  style
}) => {
  const { theme } = useAppTheme();
  return (
    <SafeAreaView
      edges={edges}
      style={[styles.root, { backgroundColor: theme.colors.background }, style]}
    >
      {children}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1
  }
});
