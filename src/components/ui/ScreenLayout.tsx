import React from "react";
import { StyleSheet, ViewStyle, StyleProp } from "react-native";
import type { Edge } from "react-native-safe-area-context";
import { ScreenSafeArea } from "@components/ui/ScreenSafeArea";

export type ScreenLayoutVariant = "full" | "content";

const VARIANT_EDGES: Record<ScreenLayoutVariant, Edge[]> = {
  /** Custom screen header or full-screen body (tab home, leads list, login). */
  full: ["top", "left", "right"],
  /** Native stack/tab header already clears the status bar. */
  content: ["left", "right"]
};

interface ScreenLayoutProps {
  children: React.ReactNode;
  /** `full` applies top safe inset; `content` assumes a nav header handles the top. */
  variant?: ScreenLayoutVariant;
  style?: StyleProp<ViewStyle>;
}

/** Standard screen wrapper — keeps layout inside the device safe area. */
export const ScreenLayout: React.FC<ScreenLayoutProps> = ({
  children,
  variant = "full",
  style
}) => (
  <ScreenSafeArea edges={VARIANT_EDGES[variant]} style={[styles.root, style]}>
    {children}
  </ScreenSafeArea>
);

const styles = StyleSheet.create({
  root: {
    flex: 1
  }
});
