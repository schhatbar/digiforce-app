import React from "react";
import { StyleSheet, ViewStyle } from "react-native";
import {
  SafeAreaView,
  type Edge
} from "react-native-safe-area-context";
import { theme } from "@theme/theme";

interface ScreenSafeAreaProps {
  children: React.ReactNode;
  edges?: Edge[];
  style?: ViewStyle;
}

/** Keeps screen content inside the device safe area (notch, status bar, home indicator). */
export const ScreenSafeArea: React.FC<ScreenSafeAreaProps> = ({
  children,
  edges = ["top", "right", "bottom", "left"],
  style
}) => (
  <SafeAreaView edges={edges} style={[styles.root, style]}>
    {children}
  </SafeAreaView>
);

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.background
  }
});
