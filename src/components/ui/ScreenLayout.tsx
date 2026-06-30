import React from "react";
import { StyleSheet, ViewStyle, StyleProp } from "react-native";
import type { Edge } from "react-native-safe-area-context";
import { ScreenSafeArea } from "@components/ui/ScreenSafeArea";

export type ScreenLayoutVariant = "full" | "content";

const VARIANT_EDGES: Record<ScreenLayoutVariant, Edge[]> = {
  /** Body below a custom ScreenHeader (header clears the status bar). */
  full: ["left", "right"],
  /** Native stack/tab header already clears the status bar. */
  content: ["left", "right"]
};

interface ScreenLayoutProps {
  children: React.ReactNode;
  /** `full` — custom ScreenHeader; `content` — native nav header above. */
  variant?: ScreenLayoutVariant;
  /** Override safe-area edges (e.g. `["top","left","right"]` for headerless loading). */
  edges?: Edge[];
  style?: StyleProp<ViewStyle>;
}

/** Standard screen wrapper — keeps layout inside the device safe area. */
export const ScreenLayout: React.FC<ScreenLayoutProps> = ({
  children,
  variant = "full",
  edges,
  style
}) => (
  <ScreenSafeArea edges={edges ?? VARIANT_EDGES[variant]} style={[styles.root, style]}>
    {children}
  </ScreenSafeArea>
);

const styles = StyleSheet.create({
  root: {
    flex: 1
  }
});
