import React from "react";
import { StyleSheet, View, ViewProps } from "react-native";
import { theme } from "@theme/theme";

interface AppCardProps extends ViewProps {
  children: React.ReactNode;
}

export const AppCard: React.FC<AppCardProps> = ({
  children,
  style,
  ...rest
}) => (
  <View style={[styles.card, style]} {...rest}>
    {children}
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    padding: theme.spacing(3),
    borderWidth: 1,
    borderColor: theme.colors.border,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 2
  }
});
